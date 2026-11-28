import { Router } from 'express'
import crypto from 'node:crypto'
import { q, tx } from '../db.js'
import { HttpError, h } from '../http.js'
import { clientIp } from '../auth.js'
import { applyWalletTx } from '../wallet.js'

const router = Router()
export const REWARD_CENTS = 5

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

async function findUser(client, identifier) {
  const value = String(identifier || '').trim().replace(/^#/, '')
  if (!value) return null
  const res = await client.query(
    `SELECT * FROM users
     WHERE id::text=$1 OR lower(user_code)=lower($1) OR lower(email)=lower($1)
     LIMIT 1`,
    [value]
  )
  return res.rows[0] || null
}

router.use(
  h(async (req, res, next) => {
    const raw =
      req.headers['x-partner-token'] ||
      (String(req.headers.authorization || '').startsWith('Bearer ')
        ? String(req.headers.authorization).slice(7)
        : '')
    const ip = clientIp(req)

    if (!raw) {
      await q(
        `INSERT INTO partner_events (kind, ip, user_agent, detail) VALUES ('missing_token',$1,$2,'Yêu cầu không kèm token')`,
        [ip, req.headers['user-agent'] || null]
      )
      throw new HttpError(401, 'Thiếu token kết nối Website 2.')
    }

    const found = await q('SELECT * FROM partner_tokens WHERE token_hash=$1', [
      hashToken(String(raw)),
    ])
    const token = found.rows[0]

    if (!token) {
      await q(
        `INSERT INTO partner_events (kind, ip, user_agent, detail) VALUES ('invalid_token',$1,$2,'Token không tồn tại')`,
        [ip, req.headers['user-agent'] || null]
      )
      throw new HttpError(401, 'Token không hợp lệ.')
    }
    if (token.revoked_at) {
      await q(
        `INSERT INTO partner_events (token_id, kind, ip, user_agent, detail) VALUES ($1,'revoked_token',$2,$3,'Token đã bị thu hồi')`,
        [token.id, ip, req.headers['user-agent'] || null]
      )
      throw new HttpError(401, 'Token đã bị thu hồi.')
    }
    if (token.expires_at && new Date(token.expires_at) < new Date()) {
      await q(
        `INSERT INTO partner_events (token_id, kind, ip, user_agent, detail) VALUES ($1,'expired_token',$2,$3,'Token đã hết hạn')`,
        [token.id, ip, req.headers['user-agent'] || null]
      )
      throw new HttpError(401, 'Token đã hết hạn.')
    }

    await q('UPDATE partner_tokens SET last_used_at=now(), last_used_ip=$1 WHERE id=$2', [
      ip,
      token.id,
    ])
    if (!token.last_used_at || Date.now() - new Date(token.last_used_at).getTime() > 600000) {
      await q(
        `INSERT INTO partner_events (token_id, kind, ip, user_agent, detail) VALUES ($1,'authorized',$2,$3,'Kết nối hợp lệ từ Website 2')`,
        [token.id, ip, req.headers['user-agent'] || null]
      )
    }

    req.partner = token
    next()
  })
)

router.get(
  '/verify',
  h(async (req, res) => {
    res.json({
      ok: true,
      token: {
        name: req.partner.name,
        prefix: req.partner.prefix,
        expires_at: req.partner.expires_at,
      },
      reward_cents: REWARD_CENTS,
    })
  })
)

router.get(
  '/users/:identifier',
  h(async (req, res) => {
    const user = await findUser({ query: q }, req.params.identifier)
    if (!user) throw new HttpError(404, 'Không tìm thấy người dùng.')
    const wallet = await q('SELECT balance_cents FROM wallets WHERE user_id=$1', [user.id])
    res.json({
      user: {
        id: user.id,
        user_code: user.user_code,
        display_name: user.display_name,
        email: user.email,
        status: user.status,
      },
      balance_cents: Number(wallet.rows[0]?.balance_cents || 0),
      reward_cents: REWARD_CENTS,
    })
  })
)

router.post(
  '/tasks/reward',
  h(async (req, res) => {
    const taskRef = String(req.body?.task_ref || '').trim()
    if (taskRef.length < 3) throw new HttpError(400, 'Thiếu mã nhiệm vụ (task_ref).')

    const result = await tx(async (client) => {
      const user = await findUser(client, req.body?.user)
      if (!user) throw new HttpError(404, 'Không tìm thấy người dùng.')
      if (user.status === 'locked') throw new HttpError(423, 'Tài khoản đang bị khóa.')
      if (!user.email_verified) throw new HttpError(403, 'Tài khoản chưa xác minh Gmail.')

      const dupe = await client.query('SELECT 1 FROM task_rewards WHERE task_ref=$1', [
        taskRef,
      ])
      if (dupe.rowCount) {
        throw new HttpError(409, 'Nhiệm vụ này đã được cộng thưởng trước đó.', {
          duplicate: true,
        })
      }

      await client.query(
        `INSERT INTO task_rewards (user_id, task_ref, reward_cents, token_id, ip)
         VALUES ($1,$2,$3,$4,$5)`,
        [user.id, taskRef, REWARD_CENTS, req.partner.id, clientIp(req)]
      )

      const wallet = await applyWalletTx(client, {
        userId: user.id,
        kind: 'reward',
        amount: REWARD_CENTS,
        reason: `Nhiệm vụ Link4M (${taskRef}) – Website 2`,
        taskRef,
      })

      await client.query(
        `INSERT INTO notifications (user_id, title, body) VALUES ($1,$2,$3)`,
        [
          user.id,
          'Nhận thưởng nhiệm vụ Website 2',
          `+€0,05 cho nhiệm vụ ${taskRef}. Số dư mới: €${(wallet.after / 100)
            .toFixed(2)
            .replace('.', ',')}.`,
        ]
      )
      await client.query(
        `INSERT INTO activity_logs (action, target_user_id, detail)
         VALUES ('partner.task_reward',$1,$2)`,
        [user.id, `Cộng €0,05 cho nhiệm vụ ${taskRef}`]
      )

      return { user, balance: wallet.after }
    })

    res.status(201).json({
      ok: true,
      user_code: result.user.user_code,
      reward_cents: REWARD_CENTS,
      balance_cents: result.balance,
    })
  })
)

export default router
