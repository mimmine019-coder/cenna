import { useEffect, useState } from 'react'
import { Check, Loader2, Search, X } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { eur, dt } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

type Order = {
  id: number
  code: string
  game_name: string
  package_label: string
  amount_cents: number
  player_id: string
  status: string
  reject_reason: string | null
  created_at: string
  display_name: string
  user_code: string
  email: string
}

const FILTERS = [
  ['all', 'Tất cả'],
  ['pending', 'Chờ duyệt'],
  ['processing', 'Đang xử lý'],
  ['success', 'Thành công'],
  ['rejected', 'Đã từ chối'],
  ['cancelled', 'Đã hủy'],
  ['failed', 'Thất bại'],
] as const

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [status, setStatus] = useState<string>('all')
  const [term, setTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState<{ code: string; action: 'reject' | 'fail' } | null>(null)
  const [reason, setReason] = useState('')

  const load = async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (status !== 'all') params.set('status', status)
    if (term.trim()) params.set('q', term.trim())
    try {
      const data = await api<{ orders: Order[] }>(`/admin/orders?${params.toString()}`)
      setOrders(data.orders)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const act = async (code: string, action: string, payload?: Record<string, unknown>) => {
    setBusy(code)
    setError('')
    setMessage('')
    try {
      await api(`/admin/orders/${code}/${action}`, { method: 'POST', body: payload })
      setDialog(null)
      setReason('')
      await load()
      setMessage(`Đã cập nhật đơn ${code}.`)
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Quản lý đơn hàng</h1>
          <p>Duyệt, hoàn tất hoặc đánh dấu thất bại cho từng đơn nạp game.</p>
        </div>
        <form
          className="search"
          onSubmit={(event) => {
            event.preventDefault()
            load()
          }}
        >
          <Search size={16} />
          <input
            placeholder="Mã đơn, User ID, ID người chơi..."
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <button className="btn small" type="submit">
            Tìm
          </button>
        </form>
      </header>

      <div className="tabs">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={status === value ? 'active' : ''}
            onClick={() => setStatus(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {message && <p className="alert ok">{message}</p>}
      {error && <p className="alert bad">{error}</p>}

      {loading ? (
        <div className="center-block">
          <Loader2 className="spin" size={24} />
        </div>
      ) : (
        <div className="table-wrap panel">
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Người dùng</th>
                <th>Trò chơi / gói</th>
                <th>ID người chơi</th>
                <th className="right">Số tiền</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="mono">{order.code}</td>
                  <td>
                    {order.display_name}
                    <span className="mono"> #{order.user_code}</span>
                  </td>
                  <td>
                    {order.game_name}
                    <span className="muted"> · {order.package_label}</span>
                  </td>
                  <td className="mono">{order.player_id}</td>
                  <td className="right strong">{eur(order.amount_cents)}</td>
                  <td>
                    <StatusBadge status={order.status} />
                    {order.reject_reason && (
                      <span className="muted small block">{order.reject_reason}</span>
                    )}
                  </td>
                  <td>{dt(order.created_at)}</td>
                  <td>
                    <div className="mini-actions">
                      {order.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className="btn small"
                            onClick={() => act(order.code, 'approve')}
                            disabled={busy === order.code}
                          >
                            <Check size={14} /> Duyệt
                          </button>
                          <button
                            type="button"
                            className="btn danger small"
                            onClick={() => setDialog({ code: order.code, action: 'reject' })}
                          >
                            <X size={14} /> Từ chối
                          </button>
                        </>
                      )}
                      {order.status === 'processing' && (
                        <>
                          <button
                            type="button"
                            className="btn small"
                            onClick={() => act(order.code, 'success')}
                            disabled={busy === order.code}
                          >
                            <Check size={14} /> Thành công
                          </button>
                          <button
                            type="button"
                            className="btn danger small"
                            onClick={() => setDialog({ code: order.code, action: 'fail' })}
                          >
                            <X size={14} /> Thất bại
                          </button>
                        </>
                      )}
                      {!['pending', 'processing'].includes(order.status) && (
                        <span className="muted small">Đã kết thúc</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!orders.length && (
                <tr>
                  <td colSpan={8} className="muted">
                    Không có đơn hàng nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {dialog && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <h2>{dialog.action === 'reject' ? 'Từ chối đơn' : 'Đánh dấu thất bại'}</h2>
            <p className="muted">
              Đơn {dialog.code}. Số tiền sẽ được hoàn vào ví người dùng.
            </p>
            <div className="field">
              <label>Lý do (bắt buộc)</label>
              <textarea
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Nhập lý do để gửi thông báo cho người dùng."
              />
            </div>
            <div className="row-actions">
              <button
                type="button"
                className="btn danger"
                onClick={() => act(dialog.code, dialog.action, { reason })}
                disabled={busy === dialog.code}
              >
                {busy === dialog.code && <Loader2 size={15} className="spin" />}
                Xác nhận
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setDialog(null)
                  setReason('')
                }}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
