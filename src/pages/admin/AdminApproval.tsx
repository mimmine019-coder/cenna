import { useEffect, useState } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { eur, dt } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

type Order = {
  id: number
  code: string
  game_name: string
  package_label: string
  item_label: string
  items: number
  amount_cents: number
  player_id: string
  player_extra: string | null
  status: string
  created_at: string
  display_name: string
  user_code: string
  email: string
}

export default function AdminApproval() {
  const [pending, setPending] = useState<Order[]>([])
  const [cancelled, setCancelled] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = async () => {
    const [p, c] = await Promise.all([
      api<{ orders: Order[] }>('/admin/orders?status=pending'),
      api<{ orders: Order[] }>('/admin/orders?status=cancelled'),
    ])
    setPending(p.orders)
    setCancelled(c.orders)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const approve = async (code: string) => {
    setBusy(code)
    setError('')
    setMessage('')
    try {
      await api(`/admin/orders/${code}/approve`, { method: 'POST' })
      await load()
      setMessage(`Đã duyệt đơn ${code}, chuyển sang Đang xử lý.`)
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setBusy('')
    }
  }

  const reject = async (code: string) => {
    setBusy(code)
    setError('')
    setMessage('')
    try {
      await api(`/admin/orders/${code}/reject`, { method: 'POST', body: { reason } })
      setRejecting(null)
      setReason('')
      await load()
      setMessage(`Đã từ chối đơn ${code} và hoàn tiền vào ví người dùng.`)
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setBusy('')
    }
  }

  if (loading) {
    return (
      <div className="center-block">
        <Loader2 className="spin" size={26} />
      </div>
    )
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Duyệt đơn nạp game</h1>
          <p>
            {pending.length} đơn đang chờ duyệt. Duyệt để chuyển sang Đang xử lý, từ chối sẽ
            hoàn tiền ngay.
          </p>
        </div>
      </header>

      {message && <p className="alert ok">{message}</p>}
      {error && <p className="alert bad">{error}</p>}

      {!pending.length ? (
        <div className="panel empty-panel">
          <Check size={34} />
          <h2>Không có đơn chờ duyệt</h2>
          <p>Tất cả đơn hàng đã được xử lý.</p>
        </div>
      ) : (
        <div className="approval-list">
          {pending.map((order) => (
            <article key={order.id} className="panel approval-card">
              <div className="order-top">
                <div>
                  <span className="order-code">{order.code}</span>
                  <h3>
                    {order.game_name} · {order.package_label}
                  </h3>
                  <p className="muted">
                    {order.items.toLocaleString('vi-VN')} {order.item_label} → ID{' '}
                    <b>{order.player_id}</b>
                    {order.player_extra ? ` · ${order.player_extra}` : ''}
                  </p>
                </div>
                <div className="order-right">
                  <StatusBadge status={order.status} />
                  <strong className="order-amount">{eur(order.amount_cents)}</strong>
                </div>
              </div>

              <dl className="order-meta">
                <div>
                  <dt>Tài khoản</dt>
                  <dd>
                    {order.display_name} <span className="mono">#{order.user_code}</span>
                  </dd>
                </div>
                <div>
                  <dt>Gmail</dt>
                  <dd>{order.email}</dd>
                </div>
                <div>
                  <dt>Thời gian đặt</dt>
                  <dd>{dt(order.created_at)}</dd>
                </div>
              </dl>

              {rejecting === order.code ? (
                <div className="confirm-box">
                  <div className="field">
                    <label>Lý do từ chối (bắt buộc)</label>
                    <textarea
                      rows={2}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="Ví dụ: ID người chơi không tồn tại."
                    />
                  </div>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => reject(order.code)}
                      disabled={busy === order.code}
                    >
                      {busy === order.code && <Loader2 size={15} className="spin" />}
                      Xác nhận từ chối & hoàn tiền
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => {
                        setRejecting(null)
                        setReason('')
                      }}
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              ) : (
                <div className="order-actions">
                  <button
                    type="button"
                    className="btn small"
                    onClick={() => approve(order.code)}
                    disabled={busy === order.code}
                  >
                    {busy === order.code ? <Loader2 size={15} className="spin" /> : <Check size={15} />}
                    DUYỆT ĐƠN
                  </button>
                  <button
                    type="button"
                    className="btn danger small"
                    onClick={() => setRejecting(order.code)}
                  >
                    <X size={15} /> TỪ CHỐI ĐƠN
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <section className="panel">
        <h2>Đơn người dùng đã hủy</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Người dùng</th>
                <th>Trò chơi</th>
                <th className="right">Số tiền</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {cancelled.map((order) => (
                <tr key={order.id}>
                  <td className="mono">{order.code}</td>
                  <td>
                    {order.display_name} <span className="mono">#{order.user_code}</span>
                  </td>
                  <td>{order.game_name}</td>
                  <td className="right strong">{eur(order.amount_cents)}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td>{dt(order.created_at)}</td>
                </tr>
              ))}
              {!cancelled.length && (
                <tr>
                  <td colSpan={6} className="muted">
                    Chưa có đơn nào bị hủy.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
