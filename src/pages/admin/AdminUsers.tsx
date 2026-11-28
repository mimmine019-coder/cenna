import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Search } from 'lucide-react'
import { api } from '../../lib/api'
import { eur, dateOnly } from '../../lib/format'

type Row = {
  id: string
  user_code: string
  display_name: string
  email: string
  status: string
  email_verified: boolean
  created_at: string
  balance_cents: number
  lock_reason: string | null
}

export default function AdminUsers() {
  const [rows, setRows] = useState<Row[]>([])
  const [term, setTerm] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async (query = '') => {
    setLoading(true)
    try {
      const data = await api<{ users: Row[] }>(
        `/admin/users${query ? `?q=${encodeURIComponent(query)}` : ''}`
      )
      setRows(data.users)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Người dùng</h1>
          <p>Tìm kiếm theo tên, User ID hoặc Gmail để xem hồ sơ và số dư.</p>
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
            placeholder="Tên, User ID, Gmail..."
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <button className="btn small" type="submit">
            Tìm
          </button>
        </form>
      </header>

      {loading ? (
        <div className="center-block">
          <Loader2 className="spin" size={24} />
        </div>
      ) : (
        <div className="table-wrap panel">
          <table>
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>User ID</th>
                <th>Gmail</th>
                <th className="right">Số dư</th>
                <th>Trạng thái</th>
                <th>Ngày đăng ký</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.display_name}</strong>
                    {!row.email_verified && <span className="badge tone-warn">Chưa xác minh</span>}
                  </td>
                  <td className="mono">#{row.user_code}</td>
                  <td>{row.email}</td>
                  <td className="right strong">{eur(row.balance_cents)}</td>
                  <td>
                    <span className={`badge ${row.status === 'active' ? 'tone-ok' : 'tone-bad'}`}>
                      {row.status === 'active' ? 'Đang hoạt động' : 'Đang bị khóa'}
                    </span>
                  </td>
                  <td>{dateOnly(row.created_at)}</td>
                  <td className="right">
                    <Link className="btn ghost small" to={`/admin/users/${row.id}`}>
                      Xem hồ sơ
                    </Link>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={7} className="muted">
                    Không tìm thấy người dùng.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
