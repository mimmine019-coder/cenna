import { Router } from 'express'
import crypto from 'node:crypto'
import { q, tx } from '../db.js'
import { HttpError, h } from '../http.js'
import { logActivity, notify, publicUser, requireAdmin, requireAuth } from '../auth.js'
import { applyWalletTx } from '../wallet.js'
import { shapeOrder } from './shop.js'

const router = Router()
router.use(requireAuth, requireAdmin)

const LOCK_DURATIONS = {
  '1m': { minutes: 1, label: '1 phút' },
  '5m': { minutes: 5, label: '5 phút' },
  '30m': { minutes: 30, label: '30 phút' },
  '1h': { minutes: 60, label: '1 giờ' },
  '6h': { minutes: 360, label: '6 giờ' },
  '12h': { minutes: 720, label: '12 giờ' },
  '1d': { minutes: 1440, label: '1 ngày' },
  '3d': { minutes: 4320, label: '3 ngày' },
  '7d': { minutes: 10080, label: '7 ngày' },
  '30d': { minutes: 43200, label: '30 ngày' },
  forever: { minutes: null, label: 'Vĩnh viễn' },
}

async function userPayload(id) {
  const [user, wallet, pending, orders, txs, locks, tasks] = await Promise.all([
    q('SELECT * FROM users WHERE id=$1', [id]),
    q('SELECT balance_cents FROM wallets WHERE user_id=$1', [id]),
    q(
      `SELECT COALESCE(SUM(amount_cents),0)::bigint AS n FROM orders
       WHERE user_id=$1 AND status IN ('pending','processing')`,
      [id]
    ),
    q(
      `SELECT o.*, g.slug AS game_slug FROM orders o JOIN games g ON g.id=o.game_id
       WHERE o.user_id=$1 ORDER BY o.created_at DESC LIMIT 30`,
      [id]
    ),
    q(
      `SELECT t.*, u.email AS actor_email FROM wallet_transactions t
       LEFT JOIN users u ON u.id=t.actor_id
       WHERE t.user_id=$1 ORDER BY t.created_at DESC LIMIT 50`,
      [id]
    ),
    q(
      `SELECT l.*, u.email AS unlocked_by_email FROM account_locks l
       LEFT JOIN users u ON u.id=l.unlocked_by
       WHERE l.user_id=$1 ORDER BY l.locked_at DESC`,
      [id]
    ),
    q(
      `SELECT * FROM task_rewards WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30`,
      [id]
    ),
  ])
  if (!user.rowCount) throw new HttpError(404, 'Không tìm thấy người dùng.')
  return {
    user: publicUser(user.rows[0]),
    balance_cents: Number(wallet.rows[0]?.balance_cents || 0),
    pending_cents: Number(pending.rows[0]?.n || 0),
    orders: orders.rows.map(shapeOrder),
    transactions: txs.rows.map((t) => ({
      ...t,
      amount_cents: Number(t.amount_cents),
      balance_before: Number(t.balance_before),
      balance_after: Number(t.balance_after),
    })),
    locks: locks.rows,
    tasks: tasks.rows.map((t) => ({ ...t, reward_cents: Number(t.reward_cents) })),
  }
}

router.get(
  '/stats',
  h(async (req, res) => {
    const [users, orders, revenue, wallet, tasks, recent] = await Promise.all([
      q(`SELECT
           count(*)::int AS total,
           count(*) FILTER (WHERE email_verified)::int AS verified,
           count(*) FILTER (WHERE status='locked')::int AS locked
         FROM users WHERE role='user'`),
      q(`SELECT status, count(*)::int AS n FROM orders GROUP BY status`),
      q(`SELECT COALESCE(SUM(amount_cents),0)::bigint AS n FROM orders WHERE status='success'`),
      q(`SELECT COALESCE(SUM(balance_cents),0)::bigint AS n FROM wallets`),
      q(`SELECT count(*)::int AS n, COALESCE(SUM(reward_cents),0)::bigint AS total FROM task_rewards`),
      q(`SELECT o.*, u.display_name, u.user_code, g.slug AS game_slug FROM orders o
         JOIN users u ON u.id=o.user_id JOIN games g ON g.id=o.game_id
         ORDER BY o.created_at DESC LIMIT 8`),
    ])
    const byStatus = Object.fromEntries(orders.rows.map((r) => [r.status, r.n]))
    res.json({
      users: users.rows[0],
      orders: {
        pending: byStatus.pending || 0,
        processing: byStatus.processing || 0,
        success: byStatus.success || 0,
        rejected: byStatus.rejected || 0,
        cancelled: byStatus.cancelled || 0,
        failed: byStatus.failed || 0,
      },
      revenue_cents: Number(revenue.rows[0].n),
      wallet_total_cents: Number(wallet.rows[0].n),
      tasks: {
        count: tasks.rows[0].n,
        reward_cents: Number(tasks.rows[0].total),
      },
      recent_orders: recent.rows.map((order) => ({
        ...shapeOrder(order),
        display_name: order.display_name,
        user_code: order.user_code,
      })),
    })
  })
)

router.get(
  '/users',
  h(async (req, res) => {
    const term = String(req.query.q || '').trim()
    const params = []
    let where = `WHERE u.role='user'`
    if (term) {
      params.push(`%${term.toLowerCase()}%`)
      where += ` AND (lower(u.display_name) LIKE $1 OR lower(u.user_code) LIKE $1 OR lower(u.email) LIKE $1)`
    }
    const rows = await q(
      `SELECT u.*, w.balance_cents,
              (SELECT l.reason FROM account_locks l
                WHERE l.user_id=u.id AND l.unlocked_at IS NULL
                ORDER BY l.locked_at DESC LIMIT 1) AS lock_reason,
              (SELECT l.unlock_at FROM account_locks l
                WHERE l.user_id=u.id AND l.unlocked_at IS NULL
                ORDER BY l.locked_at DESC LIMIT 1) AS lock_unlock_at
       FROM users u LEFT JOIN wallets w ON w.user_id=u.id
       ${where} ORDER BY u.created_at DESC LIMIT 200`,
      params
    )
    res.json({
      users: rows.rows.map((u) => ({
        ...publicUser(u),
        balance_cents: Number(u.balance_cents || 0),
        lock_reason: u.lock_reason,
        lock_unlock_at: u.lock_unlock_at,
      })),
    })
  })
)

router.get(
  '/users/:id',
  h(async (req, res) => {
    res.json(await userPayload(req.params.id))
  })
)

router.patch(
  '/users/:id',
  h(async (req, res) => {
    const { display_name, email, role, email_verified } = req.body || {}
    const target = await q('SELECT * FROM users WHERE id=$1', [req.params.id])
    if (!target.rowCount) throw new HttpError(404, 'Không tìm thấy người dùng.')

    const fields = []
    const values = []
    if (display_name !== undefined) {
      const name = String(display_name).trim()
      if (name.length < 2 || name.length > 40) {
        throw new HttpError(400, 'Tên hiển thị phải từ 2 đến 40 ký tự.')
      }
      fields.push(`display_name=$${values.length + 1}`)
      values.push(name)
    }
    if (email !== undefined) {
      const mail = String(email).trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
        throw new HttpError(400, 'Gmail không hợp lệ.')
      }
      fields.push(`email=$${values.length + 1}`)
      values.push(mail)
    }
    if (role !== undefined) {
      if (!['user', 'admin'].includes(role)) throw new HttpError(400, 'Vai trò không hợp lệ.')
      fields.push(`role=$${values.length + 1}`)
      values.push(role)
    }
    if (email_verified !== undefined) {
      fields.push(`email_verified=$${values.length + 1}`)
      values.push(Boolean(email_verified))
    }
    if (!fields.length) throw new HttpError(400, 'Không có thay đổi.')

    values.push(req.params.id)
    try {
      const updated = await q(
        `UPDATE users SET ${fields.join(', ')} WHERE id=$${values.length} RETURNING *`,
        values
      )
      await logActivity({
        actor: req.user,
        action: 'admin.user_update',
        targetUserId: req.params.id,
        detail: `Cập nhật hồ sơ: ${fields.map((f) => f.split('=')[0]).join(', ')}`,
      })
      res.json({ ok: true, user: publicUser(updated.rows[0]) })
    } catch (error) {
      if (error.code === '23505') throw new HttpError(409, 'Gmail này đã được dùng.')
      throw error
    }
  })
)

router.post(
  '/users/:id/wallet',
  h(async (req, res) => {
    const mode = String(req.body?.mode || 'add')
    const amount = Math.round(Number(req.body?.amount_cents))
    const reason = String(req.body?.reason || '').trim()

    if (!Number.isFinite(amount) || amount === 0) {
      throw new HttpError(400, 'Số tiền điều chỉnh không hợp lệ.')
    }
    if (reason.length < 3) throw new HttpError(400, 'Vui lòng nhập lý do điều chỉnh.')
    if (!['add', 'subtract', 'set'].includes(mode)) throw new HttpError(400, 'Thao tác không hợp lệ.')

    const target = await q('SELECT * FROM users WHERE id=$1', [req.params.id])
    if (!target.rowCount) throw new HttpError(404, 'Không tìm thấy người dùng.')

    const result = await tx(async (client) => {
      const wallet = await client.query(
        'SELECT balance_cents FROM wallets WHERE user_id=$1 FOR UPDATE',
        [req.params.id]
      )
      const before = Number(wallet.rows[0].balance_cents)
      const after =
        mode === 'set' ? amount : mode === 'add' ? before + amount : before - amount
      if (after < 0) throw new HttpError(400, 'Số dư sau điều chỉnh không được âm.')

      await applyWalletTx(client, {
        userId: req.params.id,
        kind: 'admin_adjust',
        amount: after - before,
        reason,
        actorId: req.user.id,
      })
      await client.query(
        `INSERT INTO activity_logs (actor_id, actor_email, action, target_user_id, detail, reason)
         VALUES ($1,$2,'admin.wallet_adjust',$3,$4,$5)`,
        [
          req.user.id,
          req.user.email,
          req.params.id,
          `Số dư: ${before} → ${after} (${mode} ${amount})`,
          reason,
        ]
      )
      await client.query(
        `INSERT INTO notifications (user_id, title, body) VALUES ($1,$2,$3)`,
        [
          req.params.id,
          'Số dư ví đã thay đổi',
          `Admin đã điều chỉnh số dư: ${(after - before >= 0 ? '+' : '') + ((after - before) / 100).toFixed(2)}€. Lý do: ${reason}`,
        ]
      )
      return { before, after }
    })

    res.json({ ok: true, ...result })
  })
)

router.get(
  '/orders',
  h(async (req, res) => {
    const status = String(req.query.status || '').trim()
    const term = String(req.query.q || '').trim()
    const params = []
    const where = []
    if (status && status !== 'all') {
      params.push(status)
      where.push(`o.status=$${params.length}`)
    }
    if (term) {
      params.push(`%${term.toLowerCase()}%`)
      where.push(
        `(lower(o.code) LIKE $${params.length} OR lower(o.player_id) LIKE $${params.length} OR lower(u.user_code) LIKE $${params.length} OR lower(u.display_name) LIKE $${params.length})`
      )
    }
    const rows = await q(
      `SELECT o.*, g.slug AS game_slug, u.display_name, u.user_code, u.email
       FROM orders o JOIN users u ON u.id=o.user_id JOIN games g ON g.id=o.game_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY o.created_at DESC LIMIT 200`,
      params
    )
    res.json({
      orders: rows.rows.map((o) => ({
        ...shapeOrder(o),
        display_name: o.display_name,
        user_code: o.user_code,
        email: o.email,
      })),
    })
  })
)

async function transition(req, from, to, extra = {}) {
  const code = String(req.params.code || '').toUpperCase()
  const reason = String(req.body?.reason || '').trim()

  return tx(async (client) => {
    const found = await client.query('SELECT * FROM orders WHERE code=$1 FOR UPDATE', [code])
    const order = found.rows[0]
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng.')
    if (!from.includes(order.status)) {
      throw new HttpError(
        409,
        `Đơn ${order.code} đang ở trạng thái "${order.status}", không thể chuyển sang "${to}".`
      )
    }
    if (to === 'rejected' && reason.length < 3) {
      throw new HttpError(400, 'Vui lòng nhập lý do từ chối đơn.')
    }

    if (extra.refund) {
      await applyWalletTx(client, {
        userId: order.user_id,
        kind: 'refund',
        amount: Number(order.amount_cents),
        reason: extra.refundReason(order, reason),
        actorId: req.user.id,
        orderCode: order.code,
      })
    }

    const updated = await client.query(
      `UPDATE orders SET status=$1, reject_reason=$2, processed_by=$3,
              processed_at=now(), updated_at=now()
       WHERE id=$4 RETURNING *`,
      [to, to === 'rejected' || to === 'failed' ? reason || null : null, req.user.id, order.id]
    )

    await client.query(
      `INSERT INTO notifications (user_id, title, body) VALUES ($1,$2,$3)`,
      [order.user_id, extra.title(order), extra.body(order, reason)]
    )
    await client.query(
      `INSERT INTO activity_logs (actor_id, actor_email, action, target_user_id, detail, reason)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        req.user.id,
        req.user.email,
        `admin.order_${to}`,
        order.user_id,
        `${order.code} (${order.game_name} ${order.package_label}) → ${to}`,
        reason || null,
      ]
    )

    return { ...updated.rows[0], game_slug: order.game_slug }
  })
}

router.post(
  '/orders/:code/approve',
  h(async (req, res) => {
    const order = await transition(req, ['pending'], 'processing', {
      title: (o) => `Đơn ${o.code} đã được duyệt`,
      body: (o) =>
        `Admin đã duyệt đơn ${o.game_name} – ${o.package_label}. Đơn đang được xử lý nạp game.`,
    })
    res.json({ ok: true, order: shapeOrder(order) })
  })
)

router.post(
  '/orders/:code/reject',
  h(async (req, res) => {
    const order = await transition(req, ['pending'], 'rejected', {
      refund: true,
      refundReason: (o) => `Hoàn tiền do từ chối đơn ${o.code}`,
      title: (o) => `Đơn ${o.code} bị từ chối`,
      body: (o, reason) =>
        `Đơn ${o.game_name} – ${o.package_label} đã bị từ chối. Lý do: ${reason}. Toàn bộ số tiền đã được hoàn vào ví.`,
    })
    res.json({ ok: true, order: shapeOrder(order) })
  })
)

router.post(
  '/orders/:code/success',
  h(async (req, res) => {
    const order = await transition(req, ['processing'], 'success', {
      title: (o) => `Nạp game thành công – ${o.code}`,
      body: (o) =>
        `${o.items} ${o.item_label} cho ID ${o.player_id} (${o.game_name}) đã được nạp thành công.`,
    })
    res.json({ ok: true, order: shapeOrder(order) })
  })
)

router.post(
  '/orders/:code/fail',
  h(async (req, res) => {
    const order = await transition(req, ['processing'], 'failed', {
      refund: true,
      refundReason: (o) => `Hoàn tiền do đơn ${o.code} thất bại`,
      title: (o) => `Đơn ${o.code} thất bại`,
      body: (o, reason) =>
        `Đơn ${o.game_name} – ${o.package_label} không thể hoàn tất. Lý do: ${reason || 'Nhà cung cấp báo lỗi'}. Số tiền đã được hoàn vào ví.`,
    })
    res.json({ ok: true, order: shapeOrder(order) })
  })
)

router.get(
  '/catalog',
  h(async (req, res) => {
    const games = await q('SELECT * FROM games ORDER BY sort, id')
    const packs = await q('SELECT * FROM packages ORDER BY game_id, sort, vnd')
    res.json({
      games: games.rows.map((g) => ({
        ...g,
        packages: packs.rows
          .filter((p) => p.game_id === g.id)
          .map((p) => ({ ...p, amount_cents: Number(p.amount_cents) })),
      })),
    })
  })
)

router.post(
  '/games',
  h(async (req, res) => {
    const { slug, name, short_name, item_label, accent, emoji, tagline } = req.body || {}
    if (!slug || !name || !short_name || !item_label) {
      throw new HttpError(400, 'Thiếu thông tin trò chơi.')
    }
    const created = await q(
      `INSERT INTO games (slug, name, short_name, item_label, accent, emoji, tagline, sort)
       VALUES ($1,$2,$3,$4,$5,$6,$7, (SELECT COALESCE(max(sort),0)+1 FROM games))
       RETURNING *`,
      [
        String(slug).trim().toLowerCase(),
        name,
        short_name,
        item_label,
        accent || '#3b82f6',
        emoji || '🎮',
        tagline || null,
      ]
    )
    await logActivity({
      actor: req.user,
      action: 'admin.game_create',
      detail: `Tạo trò chơi ${name}`,
    })
    res.status(201).json({ ok: true, game: created.rows[0] })
  })
)

router.patch(
  '/games/:id',
  h(async (req, res) => {
    const allowed = ['name', 'short_name', 'item_label', 'accent', 'emoji', 'tagline', 'active', 'sort']
    const fields = []
    const values = []
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) {
        fields.push(`${key}=$${values.length + 1}`)
        values.push(req.body[key])
      }
    }
    if (!fields.length) throw new HttpError(400, 'Không có thay đổi.')
    values.push(req.params.id)
    const updated = await q(
      `UPDATE games SET ${fields.join(', ')} WHERE id=$${values.length} RETURNING *`,
      values
    )
    await logActivity({
      actor: req.user,
      action: 'admin.game_update',
      detail: `Cập nhật trò chơi #${req.params.id}`,
    })
    res.json({ ok: true, game: updated.rows[0] })
  })
)

router.post(
  '/packages',
  h(async (req, res) => {
    const gameId = Number(req.body?.game_id)
    const vnd = Math.round(Number(req.body?.vnd))
    const amount = Math.round(Number(req.body?.amount_cents))
    const items = Math.round(Number(req.body?.items))
    if (!gameId || !vnd || !amount || !items) {
      throw new HttpError(400, 'Thông tin gói nạp không hợp lệ.')
    }
    const created = await q(
      `INSERT INTO packages (game_id, vnd, amount_cents, items, sort)
       VALUES ($1,$2,$3,$4, (SELECT COALESCE(max(sort),0)+1 FROM packages WHERE game_id=$1))
       RETURNING *`,
      [gameId, vnd, amount, items]
    )
    await logActivity({
      actor: req.user,
      action: 'admin.package_create',
      detail: `Tạo gói ${vnd}đ cho game #${gameId}`,
    })
    res.status(201).json({ ok: true, package: created.rows[0] })
  })
)

router.patch(
  '/packages/:id',
  h(async (req, res) => {
    const allowed = ['vnd', 'amount_cents', 'items', 'active', 'sort']
    const fields = []
    const values = []
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) {
        fields.push(`${key}=$${values.length + 1}`)
        values.push(req.body[key])
      }
    }
    if (!fields.length) throw new HttpError(400, 'Không có thay đổi.')
    values.push(req.params.id)
    const updated = await q(
      `UPDATE packages SET ${fields.join(', ')} WHERE id=$${values.length} RETURNING *`,
      values
    )
    await logActivity({
      actor: req.user,
      action: 'admin.package_update',
      detail: `Cập nhật gói nạp #${req.params.id}`,
    })
    res.json({ ok: true, package: updated.rows[0] })
  })
)

router.get(
  '/locks',
  h(async (req, res) => {
    const term = String(req.query.q || '').trim()
    const params = []
    let where = `WHERE u.role='user'`
    if (term) {
      params.push(`%${term.toLowerCase()}%`)
      where += ` AND (lower(u.display_name) LIKE $1 OR lower(u.user_code) LIKE $1)`
    }
    const [users, locks] = await Promise.all([
      q(
        `SELECT u.id, u.user_code, u.display_name, u.email, u.status,
                (SELECT row_to_json(l) FROM account_locks l
                  WHERE l.user_id=u.id AND l.unlocked_at IS NULL
                  ORDER BY l.locked_at DESC LIMIT 1) AS lock
         FROM users u ${where} ORDER BY u.display_name LIMIT 300`,
        params
      ),
      q(
        `SELECT l.*, u.display_name, u.user_code FROM account_locks l
         JOIN users u ON u.id=l.user_id ORDER BY l.locked_at DESC LIMIT 100`
      ),
    ])
    res.json({
      users: users.rows.map((u) => ({
        id: u.id,
        user_code: u.user_code,
        display_name: u.display_name,
        email: u.email,
        status: u.status,
        lock: u.lock,
      })),
      history: locks.rows,
      durations: Object.entries(LOCK_DURATIONS).map(([value, d]) => ({
        value,
        label: d.label,
      })),
    })
  })
)

router.post(
  '/users/:id/lock',
  h(async (req, res) => {
    const reason = String(req.body?.reason || '').trim()
    if (reason.length < 3) throw new HttpError(400, 'Bắt buộc nhập lý do khóa tài khoản.')

    const preset = LOCK_DURATIONS[req.body?.duration]
    const customMinutes = Number(req.body?.custom_minutes)
    let minutes = null
    let label = ''
    if (req.body?.duration === 'custom') {
      if (!Number.isFinite(customMinutes) || customMinutes <= 0) {
        throw new HttpError(400, 'Thời gian khóa tùy chỉnh không hợp lệ.')
      }
      minutes = Math.round(customMinutes)
      label = customMinutes >= 60 ? `${(customMinutes / 60).toFixed(1)} giờ` : `${minutes} phút`
    } else if (preset) {
      minutes = preset.minutes
      label = preset.label
    } else {
      throw new HttpError(400, 'Vui lòng chọn thời gian khóa.')
    }

    const target = await q('SELECT * FROM users WHERE id=$1', [req.params.id])
    if (!target.rowCount) throw new HttpError(404, 'Không tìm thấy người dùng.')
    if (target.rows[0].role === 'admin') {
      throw new HttpError(400, 'Không thể khóa tài khoản Admin.')
    }

    const lock = await q(
      `INSERT INTO account_locks
        (user_id, reason, duration_label, locked_by, locked_by_email, unlock_at)
       VALUES ($1,$2,$3,$4,$5,
         CASE WHEN $6::int IS NULL THEN NULL ELSE now() + ($6 || ' minutes')::interval END)
       RETURNING *`,
      [req.params.id, reason, label, req.user.id, req.user.email, minutes]
    )
    await q(`UPDATE users SET status='locked' WHERE id=$1`, [req.params.id])

    const unlockText = lock.rows[0].unlock_at
      ? new Date(lock.rows[0].unlock_at).toLocaleString('vi-VN')
      : 'Vĩnh viễn'
    await notify(
      req.params.id,
      'Tài khoản của bạn đã bị khóa',
      `Lý do: ${reason}. Thời hạn: ${label}. Mở khóa dự kiến: ${unlockText}.`
    )
    await logActivity({
      actor: req.user,
      action: 'admin.user_lock',
      targetUserId: req.params.id,
      detail: `Khóa tài khoản ${label}, mở khóa dự kiến ${unlockText}`,
      reason,
    })
    res.status(201).json({ ok: true, lock: lock.rows[0] })
  })
)

router.post(
  '/locks/:id/unlock',
  h(async (req, res) => {
    const found = await q('SELECT * FROM account_locks WHERE id=$1', [req.params.id])
    const lock = found.rows[0]
    if (!lock) throw new HttpError(404, 'Không tìm thấy bản ghi khóa.')
    if (lock.unlocked_at) throw new HttpError(400, 'Tài khoản này đã được mở khóa.')

    await q(
      'UPDATE account_locks SET unlocked_at=now(), unlocked_by=$1 WHERE id=$2',
      [req.user.id, lock.id]
    )
    await q(`UPDATE users SET status='active' WHERE id=$1`, [lock.user_id])
    await notify(
      lock.user_id,
      'Tài khoản đã được mở khóa',
      'Admin đã mở khóa tài khoản của bạn. Bạn có thể đăng nhập và sử dụng ví bình thường.'
    )
    await logActivity({
      actor: req.user,
      action: 'admin.user_unlock',
      targetUserId: lock.user_id,
      detail: 'Mở khóa tài khoản trước thời hạn',
    })
    res.json({ ok: true })
  })
)

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

async function issuePartnerToken({ name, days, actor }) {
  const raw = `cnn_${crypto.randomBytes(24).toString('hex')}`
  const created = await q(
    `INSERT INTO partner_tokens (name, prefix, token_hash, created_by, expires_at)
     VALUES ($1,$2,$3,$4, CASE WHEN $5::int IS NULL THEN NULL ELSE now() + ($5 || ' days')::interval END)
     RETURNING *`,
    [name, raw.slice(0, 12), hashToken(raw), actor.id, days || null]
  )
  return { token: raw, record: created.rows[0] }
}

router.get(
  '/tokens',
  h(async (req, res) => {
    const [tokens, events] = await Promise.all([
      q(
        `SELECT t.id, t.name, t.prefix, t.created_at, t.expires_at, t.revoked_at,
                t.last_used_at, t.last_used_ip, u.email AS created_by_email
         FROM partner_tokens t LEFT JOIN users u ON u.id=t.created_by
         ORDER BY t.created_at DESC`
      ),
      q(
        `SELECT e.*, t.name AS token_name FROM partner_events e
         LEFT JOIN partner_tokens t ON t.id=e.token_id
         ORDER BY e.created_at DESC LIMIT 40`
      ),
    ])
    res.json({
      tokens: tokens.rows.map((t) => ({
        ...t,
        status: t.revoked_at
          ? 'revoked'
          : t.expires_at && new Date(t.expires_at) < new Date()
            ? 'expired'
            : 'active',
      })),
      events: events.rows,
      admin_email: process.env.ADMIN_EMAIL || 'mimmine019@gmail.com',
    })
  })
)

router.post(
  '/tokens',
  h(async (req, res) => {
    const name = String(req.body?.name || '').trim()
    if (name.length < 2) throw new HttpError(400, 'Vui lòng đặt tên cho token.')
    const days = Number(req.body?.expires_in_days) || 90
    const { token, record } = await issuePartnerToken({
      name,
      days,
      actor: req.user,
    })
    await logActivity({
      actor: req.user,
      action: 'admin.token_create',
      detail: `Tạo token "${name}" hết hạn sau ${days} ngày`,
    })
    res.status(201).json({ ok: true, token, record: { ...record, token_hash: undefined } })
  })
)

router.post(
  '/tokens/:id/revoke',
  h(async (req, res) => {
    const found = await q('SELECT * FROM partner_tokens WHERE id=$1', [req.params.id])
    if (!found.rowCount) throw new HttpError(404, 'Không tìm thấy token.')
    await q('UPDATE partner_tokens SET revoked_at=now() WHERE id=$1', [req.params.id])
    await logActivity({
      actor: req.user,
      action: 'admin.token_revoke',
      detail: `Thu hồi token "${found.rows[0].name}"`,
    })
    res.json({ ok: true })
  })
)

router.post(
  '/tokens/:id/replace',
  h(async (req, res) => {
    const found = await q('SELECT * FROM partner_tokens WHERE id=$1', [req.params.id])
    const old = found.rows[0]
    if (!old) throw new HttpError(404, 'Không tìm thấy token.')
    await q('UPDATE partner_tokens SET revoked_at=now() WHERE id=$1', [old.id])
    const { token, record } = await issuePartnerToken({
      name: `${old.name} (thay thế)`,
      days: 90,
      actor: req.user,
    })
    await logActivity({
      actor: req.user,
      action: 'admin.token_replace',
      detail: `Tạo token thay thế cho "${old.name}"`,
    })
    res.status(201).json({ ok: true, token, record })
  })
)

router.get(
  '/logs',
  h(async (req, res) => {
    const rows = await q(
      `SELECT l.*, u.display_name AS target_name, u.user_code AS target_code
       FROM activity_logs l LEFT JOIN users u ON u.id=l.target_user_id
       ORDER BY l.created_at DESC LIMIT 150`
    )
    res.json({ logs: rows.rows })
  })
)

router.get(
  '/tasks',
  h(async (req, res) => {
    const [rows, totals] = await Promise.all([
      q(
        `SELECT t.*, u.display_name, u.user_code, u.email
         FROM task_rewards t JOIN users u ON u.id=t.user_id
         ORDER BY t.created_at DESC LIMIT 200`
      ),
      q(
        `SELECT count(*)::int AS n, COALESCE(SUM(reward_cents),0)::bigint AS total
         FROM task_rewards`
      ),
    ])
    res.json({
      tasks: rows.rows.map((t) => ({ ...t, reward_cents: Number(t.reward_cents) })),
      totals: { count: totals.rows[0].n, reward_cents: Number(totals.rows[0].total) },
    })
  })
)

router.get(
  '/suspicious',
  h(async (req, res) => {
    const [failed, events, locked] = await Promise.all([
      q(
        `SELECT email, count(*)::int AS attempts, max(created_at) AS last_at
         FROM login_attempts
         WHERE success=false AND created_at > now() - interval '7 days'
         GROUP BY email HAVING count(*) >= 3 ORDER BY attempts DESC LIMIT 50`
      ),
      q(
        `SELECT e.*, t.name AS token_name FROM partner_events e
         LEFT JOIN partner_tokens t ON t.id=e.token_id
         WHERE e.kind <> 'authorized' AND e.created_at > now() - interval '7 days'
         ORDER BY e.created_at DESC LIMIT 50`
      ),
      q(
        `SELECT l.*, u.display_name, u.user_code FROM account_locks l
         JOIN users u ON u.id=l.user_id
         WHERE l.unlocked_at IS NULL ORDER BY l.locked_at DESC LIMIT 50`
      ),
    ])
    res.json({
      failed_logins: failed.rows,
      partner_events: events.rows,
      active_locks: locked.rows,
    })
  })
)

router.post(
  '/notifications',
  h(async (req, res) => {
    const title = String(req.body?.title || '').trim()
    const body = String(req.body?.body || '').trim()
    const userId = req.body?.user_id || null
    if (title.length < 2) throw new HttpError(400, 'Tiêu đề thông báo quá ngắn.')
    if (userId) {
      await notify(userId, title, body)
    } else {
      await q(
        `INSERT INTO notifications (user_id, title, body) SELECT id, $1, $2 FROM users`,
        [title, body || null]
      )
    }
    await logActivity({
      actor: req.user,
      action: 'admin.notify',
      targetUserId: userId,
      detail: userId ? `Gửi thông báo: ${title}` : `Gửi thông báo toàn hệ thống: ${title}`,
    })
    res.status(201).json({ ok: true })
  })
)

export default router
