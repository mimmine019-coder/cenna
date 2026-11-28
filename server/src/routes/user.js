import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { q } from '../db.js'
import { HttpError, h } from '../http.js'
import { logActivity, publicUser, requireAuth, signToken } from '../auth.js'

const router = Router()
router.use('/me', requireAuth)

const TX_KIND = {
  reward: 'Thưởng nhiệm vụ',
  purchase: 'Thanh toán đơn nạp',
  refund: 'Hoàn tiền',
  admin_adjust: 'Admin điều chỉnh',
}

router.get(
  '/me',
  h(async (req, res) => {
    const [wallet, pending, unread] = await Promise.all([
      q('SELECT balance_cents FROM wallets WHERE user_id=$1', [req.user.id]),
      q(
        `SELECT COALESCE(SUM(amount_cents),0)::bigint AS n FROM orders
         WHERE user_id=$1 AND status IN ('pending','processing')`,
        [req.user.id]
      ),
      q(
        `SELECT count(*)::int AS n FROM notifications WHERE user_id=$1 AND read=false`,
        [req.user.id]
      ),
    ])
    res.json({
      user: publicUser(req.user),
      balance_cents: Number(wallet.rows[0]?.balance_cents || 0),
      pending_cents: Number(pending.rows[0]?.n || 0),
      unread_notifications: unread.rows[0].n,
    })
  })
)

router.patch(
  '/me',
  h(async (req, res) => {
    const { display_name, avatar } = req.body || {}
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
    if (avatar !== undefined) {
      const value = avatar === null ? null : String(avatar)
      if (value && value.length > 900000) {
        throw new HttpError(400, 'Ảnh đại diện quá lớn (tối đa ~650KB).')
      }
      if (value && !/^(https?:\/\/|data:image\/)/.test(value)) {
        throw new HttpError(400, 'Ảnh đại diện không hợp lệ.')
      }
      fields.push(`avatar=$${values.length + 1}`)
      values.push(value)
    }
    if (!fields.length) throw new HttpError(400, 'Không có thay đổi.')

    values.push(req.user.id)
    const updated = await q(
      `UPDATE users SET ${fields.join(', ')} WHERE id=$${values.length} RETURNING *`,
      values
    )
    await logActivity({
      actor: req.user,
      action: 'profile.update',
      targetUserId: req.user.id,
      detail: 'Cập nhật hồ sơ cá nhân',
    })
    res.json({ ok: true, user: publicUser(updated.rows[0]) })
  })
)

router.post(
  '/me/password',
  h(async (req, res) => {
    const { current_password, new_password } = req.body || {}
    const ok = await bcrypt.compare(String(current_password || ''), req.user.password_hash)
    if (!ok) throw new HttpError(400, 'Mật khẩu hiện tại không đúng.')
    if (String(new_password || '').length < 8) {
      throw new HttpError(400, 'Mật khẩu mới phải có ít nhất 8 ký tự.')
    }
    const hash = await bcrypt.hash(new_password, 10)
    const updated = await q(
      `UPDATE users SET password_hash=$1, session_version=session_version+1 WHERE id=$2 RETURNING *`,
      [hash, req.user.id]
    )
    await logActivity({
      actor: req.user,
      action: 'password.change',
      targetUserId: req.user.id,
      detail: 'Đổi mật khẩu',
    })
    res.json({ ok: true, token: signToken(updated.rows[0]) })
  })
)

router.post(
  '/me/logout-all',
  h(async (req, res) => {
    await q(
      'UPDATE users SET session_version=session_version+1 WHERE id=$1',
      [req.user.id]
    )
    await logActivity({
      actor: req.user,
      action: 'session.revoke_all',
      targetUserId: req.user.id,
      detail: 'Đăng xuất khỏi tất cả thiết bị',
    })
    res.json({ ok: true })
  })
)

router.get(
  '/me/wallet',
  h(async (req, res) => {
    const [wallet, pending, rows] = await Promise.all([
      q('SELECT balance_cents FROM wallets WHERE user_id=$1', [req.user.id]),
      q(
        `SELECT COALESCE(SUM(amount_cents),0)::bigint AS n FROM orders
         WHERE user_id=$1 AND status IN ('pending','processing')`,
        [req.user.id]
      ),
      q(
        `SELECT t.id, t.kind, t.amount_cents, t.balance_before, t.balance_after,
                t.reason, t.order_code, t.task_ref, t.created_at, u.email AS actor_email
         FROM wallet_transactions t
         LEFT JOIN users u ON u.id = t.actor_id
         WHERE t.user_id=$1 ORDER BY t.created_at DESC LIMIT 100`,
        [req.user.id]
      ),
    ])
    res.json({
      balance_cents: Number(wallet.rows[0]?.balance_cents || 0),
      pending_cents: Number(pending.rows[0]?.n || 0),
      transactions: rows.rows.map((row) => ({
        ...row,
        amount_cents: Number(row.amount_cents),
        balance_before: Number(row.balance_before),
        balance_after: Number(row.balance_after),
        kind_label: TX_KIND[row.kind] || row.kind,
      })),
    })
  })
)

router.get(
  '/me/notifications',
  h(async (req, res) => {
    const rows = await q(
      `SELECT id, title, body, read, created_at FROM notifications
       WHERE user_id=$1 ORDER BY created_at DESC LIMIT 60`,
      [req.user.id]
    )
    res.json({ notifications: rows.rows })
  })
)

router.post(
  '/me/notifications/read',
  h(async (req, res) => {
    await q('UPDATE notifications SET read=true WHERE user_id=$1', [req.user.id])
    res.json({ ok: true })
  })
)

export default router
