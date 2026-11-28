import { NavLink, Outlet } from 'react-router-dom'
import {
  ClipboardCheck,
  Gamepad2,
  KeyRound,
  LayoutDashboard,
  Lock,
  Receipt,
  ScrollText,
  ShieldCheck,
  Users,
} from 'lucide-react'

const LINKS = [
  { to: '/admin', end: true, label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Người dùng', icon: Users },
  { to: '/admin/approval', label: 'Duyệt đơn nạp game', icon: ClipboardCheck },
  { to: '/admin/orders', label: 'Quản lý đơn hàng', icon: Receipt },
  { to: '/admin/catalog', label: 'Danh mục game & gói nạp', icon: Gamepad2 },
  { to: '/admin/locks', label: 'Quản lý khóa tài khoản', icon: Lock },
  { to: '/admin/tokens', label: 'Token Management', icon: KeyRound },
  { to: '/admin/logs', label: 'Nhật ký hệ thống', icon: ScrollText },
]

export default function AdminLayout() {
  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="admin-badge">
          <ShieldCheck size={16} /> Trang quản trị
        </div>
        <nav>
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              <link.icon size={16} />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
        <p className="admin-note">Chỉ tài khoản Admin được cấp quyền mới truy cập được.</p>
      </aside>
      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  )
}
