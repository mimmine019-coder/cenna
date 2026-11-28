import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Lock, Search, Unlock } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { dt } from '../../lib/format'
import LockModal from './LockModal'

type UserRow = {
  id: string
  user_code: string
  display_name: string
  email: string
  status: string
  lock: { id: number; reason: string; duration_label: string; unlock_at: string | null } | null
}

type HistoryRow = {
  id: number
  user_code: string
  display_name: string
  reason: string
  duration_label: string
  locked_at: string
  unlock_at: string | null
  unlocked_at: string | null
  locked_by_email: string | null
}

export default function AdminLocks() {
  const [users, setUsers] = useState<UserRow[]>([])
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [term, setTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [target, setTarget] = useState<UserRow | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = async (query = '') => {
    setLoading(true)
    try {
      const data = await api<{ users: UserRow[]; history: HistoryRow[] }>(
        `/admin/locks${query ? `?q=${encodeURIComponent(query)}` : ''}`
      )
      setUsers(data.users)
      setHistory(data.history)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const unlock = async (lockId: number) => {
    setError('')
    setMessage('')
    try {
      await api(`/admin/locks/${lockId}/unlock`, { method: 'POST' })
      await load(term)
      setMessage('Đã mở khóa tài khoản.')
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Quản lý khóa tài khoản</h1>
          <p>Khóa tài khoản có thời hạn hoặc vĩnh viễn, mở khóa trước hạn khi cần.</p>
        </div>
        <form
          className="search"
          onSubmit={(event) => {
            event.preventDefault()
            load(term)
          }}
        >
          <Search size={16} />
          <input
            placeholder="Tên hoặc User ID..."
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <button className="btn small" type="submit">
            Tìm
          </button>
        </form>
      </header>

      {message && <p className="alert ok">{message}</p>}
      {error && <p className="alert bad">{error}</p>}

      {loading ? (
        <div className="center-block">
          <Loader2 className="spin" size={24} />
        </div>
      ) : (
        <div className="lock-list">
          {users.map((user) => (
            <article key={user.id} className="panel lock-row">
              <div>
                <strong>{user.display_name}</strong>
                <p className="muted small">
                  User ID: <span className="mono">#{user.user_code}</span>
                </p>
                {user.lock && (
                  <p className="muted small">
                    Lý do: {user.lock.reason} · {user.lock.duration_label}
                  </p>
                )}
              </div>
              <div className="lock-actions">
                <span className={`badge ${user.status === 'active' ? 'tone-ok' : 'tone-bad'}`}>
                  {user.status === 'active' ? 'Đang hoạt động' : 'Đang bị khóa'}
                </span>
                {user.status === 'active' ? (
                  <button type="button" className="btn danger small" onClick={() => setTarget(user)}>
                    <Lock size={14} /> KHÓA TÀI KHOẢN
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn small"
                    onClick={() => user.lock && unlock(user.lock.id)}
                  >
                    <Unlock size={14} /> MỞ KHÓA NGAY
                  </button>
                )}
                <Link className="btn ghost small" to={`/admin/users/${user.id}`}>
                  Hồ sơ
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="panel">
        <h2>Lịch sử khóa & mở khóa</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Lý do</th>
                <th>Thời hạn</th>
                <th>Khóa lúc</th>
                <th>Mở khóa dự kiến</th>
                <th>Mở khóa thực tế</th>
                <th>Admin</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row.id}>
                  <td>
                    {row.display_name} <span className="mono">#{row.user_code}</span>
                  </td>
                  <td>{row.reason}</td>
                  <td>{row.duration_label}</td>
                  <td>{dt(row.locked_at)}</td>
                  <td>{row.unlock_at ? dt(row.unlock_at) : 'Vĩnh viễn'}</td>
                  <td>{row.unlocked_at ? dt(row.unlocked_at) : '—'}</td>
                  <td>{row.locked_by_email || '—'}</td>
                </tr>
              ))}
              {!history.length && (
                <tr>
                  <td colSpan={7} className="muted">
                    Chưa có lịch sử khóa.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {target && (
        <LockModal
          userId={target.id}
          userName={`${target.display_name} (#${target.user_code})`}
          onClose={() => setTarget(null)}
          onDone={async () => {
            setTarget(null)
            await load(term)
            setMessage('Đã khóa tài khoản và gửi thông báo cho người dùng.')
          }}
        />
      )}
    </div>
  )
}
