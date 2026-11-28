import { Router } from 'express'
import crypto from 'node:crypto'
import { q, tx } from '../db.js'
import { HttpError, h } from '../http.js'
import { notify, requireAuth } from '../auth.js'
import { applyWalletTx } from '../wallet.js'

const router = Router()

const STATUS = {
  pending: 'Chờ Admin duyệt',
  processing: 'Đang xử lý',
  success: 'Thành công',
  rejected: 'Đã từ chối',
  cancelled: 'Đã hủy',
  failed: 'Thất bại',
}

export function orderCode() {
  const part = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `CG-${part}`
}

export function shapeOrder(row) {
  return {
    id: row.id,
    code: row.code,
    game_slug: row.game_slug,
    game_name: row.game_name,
    package_label: row.package_label,
    item_label: row.item_label,
    items: row.items,
    amount_cents: Number(row.amount_cents),
    player_id: row.player_id,
    player_extra: row.player_extra,
    status: row.status,
    status_label: STATUS[row.status] || row.status,
    reject_reason: row.reject_reason,
    created_at: row.created_at,
    updated_at: row.updated_at,
    can_cancel: row.status === 'pending',
  }
}

router.get(
  '/games',
  h(async (req, res) => {
    const rows = await q(
      `SELECT g.*, count(p.id)::int AS package_count,
              min(p.amount_cents)::bigint AS from_cents
       FROM games g
       LEFT JOIN packages p ON p.game_id=g.id AND p.active
       WHERE g.active
       GROUP BY g.id ORDER BY g.sort, g.id`
    )
    res.json({
      games: rows.rows.map((g) => ({ ...g, from_cents: Number(g.from_cents || 0) })),
    })
  })
)

router.get(
  '/games/:slug',
  h(async (req, res) => {
    const found = await q('SELECT * FROM games WHERE slug=$1 AND active', [
      req.params.slug,
    ])
    const game = found.rows[0]
    if (!game) throw new HttpError(404, 'Không tìm thấy trò chơi.')
    const packs = await q(
      `SELECT * FROM packages WHERE game_id=$1 AND active ORDER BY sort, vnd`,
      [game.id]
    )
    res.json({
      game,
      packages: packs.rows.map((p) => ({ ...p, amount_cents: Number(p.amount_cents) })),
    })
  })
)

router.use('/orders', requireAuth)

router.post(
  '/orders',
  h(async (req, res) => {
    const packageId = Number(req.body?.package_id)
    const playerId = String(req.body?.player_id || '').trim()
    const playerExtra = String(req.body?.player_extra || '').trim() || null

    if (!Number.isInteger(packageId)) throw new HttpError(400, 'Gói nạp không hợp lệ.')
    if (playerId.length < 3 || playerId.length > 64) {
      throw new HttpError(400, 'ID người chơi phải từ 3 đến 64 ký tự.')
    }
    if (!req.user.email_verified) {
      throw new HttpError(403, 'Vui lòng xác minh Gmail trước khi đặt đơn.')
    }

    const result = await tx(async (client) => {
      const pack = await client.query(
        `SELECT p.*, g.name AS game_name, g.slug AS game_slug, g.item_label
         FROM packages p JOIN games g ON g.id=p.game_id
         WHERE p.id=$1 AND p.active AND g.active`,
        [packageId]
      )
      const p = pack.rows[0]
      if (!p) throw new HttpError(400, 'Gói nạp không tồn tại hoặc đã ngừng bán.')

      const amount = Number(p.amount_cents)
      const label = `${p.vnd.toLocaleString('vi-VN')}đ`

      await applyWalletTx(client, {
        userId: req.user.id,
        kind: 'purchase',
        amount: -amount,
        reason: `Đặt đơn ${p.game_name} – ${label}`,
      })

      let code = orderCode()
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const clash = await client.query('SELECT 1 FROM orders WHERE code=$1', [code])
        if (!clash.rowCount) break
        code = orderCode()
      }

      const created = await client.query(
        `INSERT INTO orders
          (code, user_id, game_id, package_id, game_name, package_label, item_label,
           items, amount_cents, player_id, player_extra)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING *`,
        [
          code,
          req.user.id,
          p.game_id,
          p.id,
          p.game_name,
          label,
          p.item_label,
          p.items,
          amount,
          playerId,
          playerExtra,
        ]
      )

      await client.query(
        `INSERT INTO notifications (user_id, title, body) VALUES ($1,$2,$3)`,
        [
          req.user.id,
          'Đơn hàng đã được gửi',
          `Mã đơn ${code} – ${p.game_name} ${label}. Vui lòng chờ Admin duyệt.`,
        ]
      )

      return { ...created.rows[0], game_slug: p.game_slug }
    })

    res.status(201).json({
      ok: true,
      order: shapeOrder(result),
      message: 'Đơn hàng của bạn đã được gửi. Vui lòng chờ Admin duyệt.',
    })
  })
)

router.get(
  '/orders',
  h(async (req, res) => {
    const rows = await q(
      `SELECT o.*, g.slug AS game_slug FROM orders o
       JOIN games g ON g.id=o.game_id
       WHERE o.user_id=$1 ORDER BY o.created_at DESC`,
      [req.user.id]
    )
    res.json({ orders: rows.rows.map(shapeOrder) })
  })
)

router.post(
  '/orders/:code/cancel',
  h(async (req, res) => {
    const code = String(req.params.code || '').toUpperCase()

    const result = await tx(async (client) => {
      const found = await client.query(
        `SELECT * FROM orders WHERE code=$1 AND user_id=$2 FOR UPDATE`,
        [code, req.user.id]
      )
      const order = found.rows[0]
      if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng.')
      if (order.status !== 'pending') {
        throw new HttpError(
          400,
          'Chỉ có thể hủy đơn khi đơn còn ở trạng thái Chờ Admin duyệt.'
        )
      }

      await applyWalletTx(client, {
        userId: req.user.id,
        kind: 'refund',
        amount: Number(order.amount_cents),
        reason: `Hoàn tiền do hủy đơn ${order.code}`,
        orderCode: order.code,
      })

      const updated = await client.query(
        `UPDATE orders SET status='cancelled', updated_at=now() WHERE id=$1 RETURNING *`,
        [order.id]
      )
      await client.query(
        `INSERT INTO notifications (user_id, title, body) VALUES ($1,$2,$3)`,
        [
          req.user.id,
          'Đơn hàng đã hủy',
          `Đơn ${order.code} đã được hủy và hoàn €${(Number(order.amount_cents) / 100)
            .toFixed(2)
            .replace('.', ',')} vào ví.`,
        ]
      )
      await client.query(
        `INSERT INTO activity_logs (actor_id, actor_email, action, target_user_id, detail, reason)
         VALUES ($1,$2,'order.cancel',$1,$3,'Người dùng hủy đơn')`,
        [req.user.id, req.user.email, order.code]
      )

      return updated.rows[0]
    })

    res.json({ ok: true, order: shapeOrder(result) })
  })
)

export default router
