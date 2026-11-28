import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ClipboardCheck,
  Coins,
  Loader2,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import { api } from '../../lib/api'
import { eur, dt } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

type Stats = {
  users: { total: number; verified: number; locked: number }
  orders: Record<string, number>
  revenue_cents: number
  wallet_total_cents: number
  tasks: { count: number; reward_cents: number }
  recent_orders: Array<{
    id: number
    code: string
    game_name: string
    package_label: string
    amount_cents: number
    status: string
    created_at: string
    display_name?: string
    user_code?: string
  }>
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<Stats>('/admin/stats')
      .then(setStats)
      .finally(() => setLoading(false))
  }, [])

  if (loading || !stats) {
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
          <h1>Tổng quan hệ thống</h1>
          <p>Toàn bộ người dùng, đơn nạp và dòng tiền trong một màn hình.</p>
        </div>
      </header>

      <div className="stat-grid">
        <div className="stat-card">
          <Users size={18} />
          <span>Người dùng</span>
          <strong>{stats.users.total}</strong>
          <small>{stats.users.verified} đã xác minh Gmail</small>
        </div>
        <div className="stat-card">
          <ClipboardCheck size={18} />
          <span>Đơn chờ duyệt</span>
          <strong>{stats.orders.pending || 0}</strong>
          <small>{stats.orders.processing || 0} đang xử lý</small>
        </div>
        <div className="stat-card">
          <TrendingUp size={18} />
          <span>Doanh thu thành công</span>
          <strong>{eur(stats.revenue_cents)}</strong>
          <small>{stats.orders.success || 0} đơn thành công</small>
        </div>
        <div className="stat-card">
          <Wallet size={18} />
          <span>Tổng số dư ví</span>
          <strong>{eur(stats.wallet_total_cents)}</strong>
          <small>{stats.users.locked} tài khoản đang khóa</small>
        </div>
        <div className="stat-card">
          <Coins size={18} />
          <span>Thưởng Website 2</span>
          <strong>{eur(stats.tasks.reward_cents)}</strong>
          <small>{stats.tasks.count} nhiệm vụ hợp lệ</small>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Đơn nạp gần đây</h2>
          <Link className="btn ghost small" to="/admin/orders">
            <Receipt size={15} /> Tất cả đơn
          </Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Người dùng</th>
                <th>Trò chơi</th>
                <th>Gói</th>
                <th className="right">Số tiền</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_orders.map((order) => (
                <tr key={order.id}>
                  <td className="mono">{order.code}</td>
                  <td>
                    {order.display_name || '—'}
                    {order.user_code && <span className="muted"> #{order.user_code}</span>}
                  </td>
                  <td>{order.game_name}</td>
                  <td>{order.package_label}</td>
                  <td className="right strong">{eur(order.amount_cents)}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td>{dt(order.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
