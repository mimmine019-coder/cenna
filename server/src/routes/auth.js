import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { q, tx } from '../db.js'
import { HttpError, h } from '../http.js'
import {
  DEV_CODES,
  checkCaptcha,
  clientIp,
  consumeCode,
  issueCode,
  makeCaptcha,
  notify,
  publicUser,
  signToken,
  activeLock,
} from '../auth.js'
import { sendMail } from '../mailer.js'

const router = Router()

async function nextUserCode(client) {
  const res = await client.query(`SELECT nextval('user_code_seq') AS n`)
  return `CN${String(res.rows[0].n).padStart(6, '0')}`
}

async function walletOf(userId) {
  const res = await q(
    `SELECT balance_cents FROM wallets WHERE user_id=$1`,
    [userId]
  )
  return Number(res.rows[0]?.balance_cents || 0)
}

router.get(
  '/captcha',
  h(async (req, res) => {
    res.json(makeCaptcha())
  })
)

router.post(
  '/register',
  h(async (req, res) => {
    const { email, password, display_name, captcha_token, captcha_answer } =
      req.body || {}

    if (!checkCaptcha(captcha_token, captcha_answer)) {
      throw new HttpError(400, 'Mã CAPTCHA không đúng hoặc đã hết hạn.')
    }

    const mail = String(email || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      throw new HttpError(400, 'Gmail không hợp lệ.')
    }
    if (String(password || '').length < 8) {
      throw new HttpError(400, 'Mật khẩu phải có ít nhất 8 ký tự.')
    }

    const exists = await q('SELECT 1 FROM users WHERE email=$1', [mail])
    if (exists.rowCount) {
      throw new HttpError(409, 'Gmail này đã được đăng ký.')
    }

    const hash = await bcrypt.hash(password, 10)
    const name = String(display_name || '').trim() || mail.split('@')[0]

    const user = await tx(async (client) => {
      const code = await nextUserCode(client)
      const created = await client.query(
        `INSERT INTO users (user_code, email, password_hash, display_name)
         VALUES ($1,$2,$3,$4) RETURNING *`,
        [code, mail, hash, name.slice(0, 40)]
      )
      await client.query('INSERT INTO wallets (user_id) VALUES ($1)', [
        created.rows[0].id,
      ])
      return created.rows[0]
    })

    const code = await issueCode(user.id, 'verify')
    await sendMail({
      to: mail,
      subject: 'CENNA GAME REWARDS – Xác minh Gmail',
      text: `Xin chào ${name}, mã xác minh Gmail của bạn là ${code}. Mã có hiệu lực 15 phút.`,
    })
    await notify(
      user.id,
      'Chào mừng đến CENNA GAME REWARDS',
      'Hãy xác minh Gmail để bắt đầu nạp game bằng số dư ví.'
    )

    res.status(201).json({
      ok: true,
      email: mail,
      dev_code: DEV_CODES ? code : undefined,
      message: 'Đã tạo tài khoản. Vui lòng xác minh Gmail.',
    })
  })
)

router.post(
  '/verify-email',
  h(async (req, res) => {
    const mail = String(req.body?.email || '').trim().toLowerCase()
    const found = await q('SELECT * FROM users WHERE email=$1', [mail])
    const user = found.rows[0]
    if (!user) throw new HttpError(404, 'Không tìm thấy tài khoản.')
    if (user.email_verified) {
      return res.json({ ok: true, already: true, token: signToken(user), user: publicUser(user) })
    }
    await consumeCode(user.id, 'verify', req.body?.code)
    const updated = await q(
      `UPDATE users SET email_verified=true WHERE id=$1 RETURNING *`,
      [user.id]
    )
    await notify(
      user.id,
      'Gmail đã được xác minh',
      'Bạn có thể nạp game bằng số dư ví ngay bây giờ.'
    )
    res.json({
      ok: true,
      token: signToken(updated.rows[0]),
      user: publicUser(updated.rows[0]),
      balance_cents: await walletOf(user.id),
    })
  })
)

router.post(
  '/resend-code',
  h(async (req, res) => {
    const mail = String(req.body?.email || '').trim().toLowerCase()
    const found = await q('SELECT * FROM users WHERE email=$1', [mail])
    const user = found.rows[0]
    if (!user) throw new HttpError(404, 'Không tìm thấy tài khoản.')
    const code = await issueCode(user.id, 'verify')
    await sendMail({
      to: mail,
      subject: 'CENNA GAME REWARDS – Mã xác minh mới',
      text: `Mã xác minh Gmail của bạn là ${code}. Mã có hiệu lực 15 phút.`,
    })
    res.json({ ok: true, dev_code: DEV_CODES ? code : undefined })
  })
)

router.post(
  '/login',
  h(async (req, res) => {
    const { email, password, captcha_token, captcha_answer } = req.body || {}
    if (!checkCaptcha(captcha_token, captcha_answer)) {
      throw new HttpError(400, 'Mã CAPTCHA không đúng hoặc đã hết hạn.')
    }

    const mail = String(email || '').trim().toLowerCase()
    const ip = clientIp(req)

    const failures = await q(
      `SELECT count(*)::int AS n FROM login_attempts
       WHERE email=$1 AND success=false AND created_at > now() - interval '15 minutes'`,
      [mail]
    )
    if (failures.rows[0].n >= 5) {
      throw new HttpError(
        429,
        'Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.'
      )
    }

    const found = await q('SELECT * FROM users WHERE email=$1', [mail])
    const user = found.rows[0]
    const ok = user ? await bcrypt.compare(String(password || ''), user.password_hash) : false

    await q('INSERT INTO login_attempts (email, ip, success) VALUES ($1,$2,$3)', [
      mail,
      ip,
      ok,
    ])

    if (!ok) throw new HttpError(401, 'Gmail hoặc mật khẩu không đúng.')

    if (user.status === 'locked') {
      const lock = await activeLock(user.id)
      if (lock) {
        throw new HttpError(423, 'Tài khoản của bạn đã bị khóa.', {
          locked: true,
          lock: {
            reason: lock.reason,
            locked_at: lock.locked_at,
            unlock_at: lock.unlock_at,
            duration_label: lock.duration_label,
            locked_by_email: lock.locked_by_email,
          },
        })
      }
      await q(`UPDATE users SET status='active' WHERE id=$1`, [user.id])
      user.status = 'active'
    }

    if (!user.email_verified) {
      throw new HttpError(403, 'Vui lòng xác minh Gmail trước khi đăng nhập.', {
        unverified: true,
        email: user.email,
      })
    }

    await q('UPDATE users SET last_login_at=now() WHERE id=$1', [user.id])

    res.json({
      token: signToken(user),
      user: publicUser(user),
      balance_cents: await walletOf(user.id),
    })
  })
)

router.post(
  '/forgot',
  h(async (req, res) => {
    const mail = String(req.body?.email || '').trim().toLowerCase()
    const found = await q('SELECT * FROM users WHERE email=$1', [mail])
    const user = found.rows[0]
    let devCode
    if (user) {
      const code = await issueCode(user.id, 'reset')
      await sendMail({
        to: mail,
        subject: 'CENNA GAME REWARDS – Đặt lại mật khẩu',
        text: `Mã đặt lại mật khẩu của bạn là ${code}. Mã có hiệu lực 15 phút.`,
      })
      if (DEV_CODES) devCode = code
    }
    res.json({
      ok: true,
      dev_code: devCode,
      message: 'Nếu Gmail tồn tại, mã đặt lại mật khẩu đã được gửi.',
    })
  })
)

router.post(
  '/reset',
  h(async (req, res) => {
    const mail = String(req.body?.email || '').trim().toLowerCase()
    const found = await q('SELECT * FROM users WHERE email=$1', [mail])
    const user = found.rows[0]
    if (!user) throw new HttpError(404, 'Không tìm thấy tài khoản.')
    if (String(req.body?.password || '').length < 8) {
      throw new HttpError(400, 'Mật khẩu phải có ít nhất 8 ký tự.')
    }
    await consumeCode(user.id, 'reset', req.body?.code)
    const hash = await bcrypt.hash(req.body.password, 10)
    const updated = await q(
      `UPDATE users SET password_hash=$1, session_version=session_version+1 WHERE id=$2 RETURNING *`,
      [hash, user.id]
    )
    await notify(user.id, 'Mật khẩu đã được đặt lại', 'Bạn đã đổi mật khẩu thành công.')
    res.json({
      ok: true,
      token: signToken(updated.rows[0]),
      user: publicUser(updated.rows[0]),
    })
  })
)

export default router
