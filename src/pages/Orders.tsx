import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Loader2, Receipt, XCircle } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { eur, dt } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'

type Order = {
  id: number
  code: string
  game_slug: string
  game_name: string
  package_label: string
  item_label: string
  items: number
  amount_cents: number
  player_id: string
  player_extra: string | null
  status: string
  reject_reason: string | null
  created_at: string
  can_cancel: boolean
}

const FILTERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'processing', label: 'Đang xử lý' },
  { value: 'success', label: 'Thành công' },
  { value: 'rejected', label: 'Từ chối' },
  { value: 'cancelled', label: 'Đã hủy' },
  { value: 'failed', label: 'Thất bại' },
]

export default function Orders() {
  const { refresh } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null)
  const [acknowledged, setAcknowledged] = useState<string[]>([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = async () => {
    const data = await api<{ orders: Order[] }>('/orders')
    setOrders(data.orders)
  }

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const cancelOrder = async (code: string) => {
    setBusy(code)
    setError('')
    setNotice('')
    try {
      await api(`/orders/${code}/cancel`, { method: 'POST' })
      await load()
      await refresh()
      setConfirmCancel(null)
      setNotice(`Đã hủy đơn ${code} và hoàn tiền vào ví.`)
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setBusy('')
    }
  }

  const visible = orders.filter((order) => filter === 'all' || order.status === filter)

  if (loading) {
    return (
      <div className="center-block">
        <Loader2 className="spin" size={28} />
      </div>
    )
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Lịch sử mua hàng</h1>
          <p>Theo dõi mã đơn, trạng thái và hủy đơn khi còn chờ Admin duyệt.</p>
        </div>
        <Link className="btn ghost" to="/shop">
          Nạp game
        </Link>
      </header>

      <div className="tabs">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={filter === item.value ? 'active' : ''}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice && <p className="alert ok">{notice}</p>}
      {error && <p className="alert bad">{error}</p>}

      {!visible.length ? (
        <div className="panel empty-panel">
          <Receipt size={36} />
          <h2>Chưa có đơn hàng</h2>
          <p>Đơn nạp game của bạn sẽ xuất hiện tại đây.</p>
          <Link className="btn" to="/shop">
            Chọn gói nạp
          </Link>
        </div>
      ) : (
        <div className="order-list">
          {visible.map((order) => (
            <article key={order.id} className="order-card">
              <div className="order-top">
                <div>
                  <span className="order-code">{order.code}</span>
                  <h3>{order.game_name}</h3>
                  <p className="muted">
                    {order.items.toLocaleString('vi-VN')} {order.item_label} ·{' '}
                    {order.package_label}
                  </p>
                </div>
                <div className="order-right">
                  <StatusBadge status={order.status} />
                  <strong className="order-amount">{eur(order.amount_cents)}</strong>
                </div>
              </div>

              <dl className="order-meta">
                <div>
                  <dt>ID người chơi</dt>
                  <dd>{order.player_id}</dd>
                </div>
                {order.player_extra && (
                  <div>
                    <dt>Thông tin thêm</dt>
                    <dd>{order.player_extra}</dd>
                  </div>
                )}
                <div>
                  <dt>Thời gian</dt>
                  <dd>{dt(order.created_at)}</dd>
                </div>
                {order.reject_reason && (
                  <div>
                    <dt>Lý do</dt>
                    <dd>{order.reject_reason}</dd>
                  </div>
                )}
              </dl>

              {order.status === 'pending' && !acknowledged.includes(order.code) && (
                <div className="order-actions">
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => setAcknowledged((prev) => [...prev, order.code])}
                  >
                    <CheckCircle2 size={15} /> ĐỒNG Ý
                  </button>
                  <button
                    type="button"
                    className="btn danger small"
                    onClick={() => setConfirmCancel(order.code)}
                  >
                    <XCircle size={15} /> HỦY ĐƠN HÀNG
                  </button>
                </div>
              )}

              {acknowledged.includes(order.code) && order.status === 'pending' && (
                <p className="hint">
                  Đơn được giữ lại và tiếp tục chờ Admin duyệt. Số tiền không thay đổi.
                </p>
              )}

              {confirmCancel === order.code && (
                <div className="confirm-box">
                  <p>
                    Xác nhận hủy đơn <b>{order.code}</b>? Toàn bộ{' '}
                    <b>{eur(order.amount_cents)}</b> sẽ được hoàn vào ví ngay lập tức.
                  </p>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => cancelOrder(order.code)}
                      disabled={busy === order.code}
                    >
                      {busy === order.code && <Loader2 size={15} className="spin" />}
                      Xác nhận hủy
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => setConfirmCancel(null)}
                    >
                      Không hủy
                    </button>
                  </div>
                </div>
              )}

              {order.status === 'processing' && (
                <p className="hint">
                  Đơn đã được Admin duyệt và đang xử lý — không thể tự hủy.
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
