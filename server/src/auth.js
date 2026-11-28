import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { q } from './db.js'
import { HttpError } from './http.js'

export const SECRET = process.env.JWT_SECRET || 'cenna-dev-insecure-secret'
export const DEV_CODES = process.env.BASE44_PREVIEW_MODE === '1'

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, sv: user.session_version },
    SECRET,
    { expiresIn: '7d' }
  )
}

export function publicUser(row) {
  return {
    id: row.id,
    user_code: row.user_code,
    email: row.email,
    display_name: row.display_name,
    avatar: row.avatar,
    role: row.role,
    status: row.status,
    email_verified: row.email_verified,
    created_at: row.created_at,
    last_login_at: row.last_login_at,
  }
}

export function makeCaptcha() {
  const a = 2 + Math.floor(Math.random() * 8)
  const b = 2 + Math.floor(Math.random() * 8)
  const payload = Buffer.from(
    JSON.stringify({ a, b, exp: Date.now() + 5 * 60 * 1000 })
  ).toString('base64url')
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url')
  return { token: `${payload}.${sig}`, question: `${a} + ${b} = ?` }
}

export function checkCaptcha(token, answer) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false
  const [payload, sig] = token.split('.')
  const expected = crypto
    .createHmac('sha256', SECRET)
    .update(payload)
    .digest('base64url')
  if (sig.length !== expected.length) return false
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false
  try {
    const { a, b, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (Date.now() > exp) return false
    return Number(answer) === a + b
  } catch {
    return false
  }
}

export async function activeLock(userId) {
  const res = await q(
    `SELECT * FROM account_locks
     WHERE user_id=$1 AND unlocked_at IS NULL
       AND (unlock_at IS NULL OR unlock_at > now())
     ORDER BY locked_at DESC LIMIT 1`,
    [userId]
  )
  return res.rows[0] || null
}

async function releaseExpiredLock(user) {
  if (user.status !== 'locked') return
  const res = await q(
    `SELECT * FROM account_locks
     WHERE user_id=$1 AND unlocked_at IS NULL
     ORDER BY locked_at DESC LIMIT 1`,
    [user.id]
  )
  const lock = res.rows[0]
  if (lock && lock.unlock_at && new Date(lock.unlock_at) <= new Date()) {
    await q('UPDATE account_locks SET unlocked_at=now() WHERE id=$1', [lock.id])
    await q(`UPDATE users SET status='active' WHERE id=$1`, [user.id])
    user.status = 'active'
  }
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token) throw new HttpError(401, 'Bạn cần đăng nhập.')
    let payload
    try {
      payload = jwt.verify(token, SECRET)
    } catch {
      throw new HttpError(401, 'Phiên đăng nhập đã hết hạn.')
    }
    const res2 = await q('SELECT * FROM users WHERE id=$1', [payload.sub])
    const user = res2.rows[0]
    if (!user) throw new HttpError(401, 'Tài khoản không tồn tại.')
    if (user.session_version !== payload.sv) {
      throw new HttpError(401, 'Phiên đăng nhập đã bị thu hồi.')
    }
    await releaseExpiredLock(user)
    if (user.status === 'locked') {
      const lock = await activeLock(user.id)
      throw new HttpError(423, 'Tài khoản của bạn đã bị khóa.', {
        locked: true,
        lock: lock
          ? {
              reason: lock.reason,
              locked_at: lock.locked_at,
              unlock_at: lock.unlock_at,
              duration_label: lock.duration_label,
              locked_by_email: lock.locked_by_email,
            }
          : null,
      })
    }
    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return next(new HttpError(403, 'Bạn không có quyền truy cập trang quản trị.'))
  }
  next()
}

export async function issueCode(userId, purpose, minutes = 15) {
  await q(
    `UPDATE auth_codes SET used=true WHERE user_id=$1 AND purpose=$2 AND used=false`,
    [userId, purpose]
  )
  const code = String(100000 + crypto.randomInt(900000))
  await q(
    `INSERT INTO auth_codes (user_id, code, purpose, expires_at)
     VALUES ($1,$2,$3, now() + ($4 || ' minutes')::interval)`,
    [userId, code, purpose, String(minutes)]
  )
  return code
}

export async function consumeCode(userId, purpose, code) {
  const res = await q(
    `SELECT * FROM auth_codes
     WHERE user_id=$1 AND purpose=$2 AND code=$3 AND used=false AND expires_at > now()
     ORDER BY created_at DESC LIMIT 1`,
    [userId, purpose, String(code || '').trim()]
  )
  if (!res.rowCount) {
    throw new HttpError(400, 'Mã xác minh không đúng hoặc đã hết hạn.')
  }
  await q('UPDATE auth_codes SET used=true WHERE id=$1', [res.rows[0].id])
}

export function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  const ip = Array.isArray(forwarded)
    ? forwarded[0]
    : String(forwarded || '').split(',')[0].trim()
  return ip || req.socket?.remoteAddress || 'unknown'
}

export async function logActivity({
  actor,
  action,
  targetUserId,
  detail,
  reason,
}) {
  await q(
    `INSERT INTO activity_logs (actor_id, actor_email, action, target_user_id, detail, reason)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      actor?.id || null,
      actor?.email || null,
      action,
      targetUserId || null,
      detail || null,
      reason || null,
    ]
  )
}

export async function notify(userId, title, body) {
  await q('INSERT INTO notifications (user_id, title, body) VALUES ($1,$2,$3)', [
    userId,
    title,
    body || null,
  ])
}
