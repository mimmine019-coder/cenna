import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Bell,
  Gamepad2,
  Home,
  LayoutDashboard,
  LogIn,
  Receipt,
  Shield,
  Wallet,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { eur } from '../lib/format'

function Avatar({ name, src }: { name: string; src?: string | null }) {
  if (src) return <img className="avatar" src={src} alt={name} />
  return <span className="avatar avatar-fallback">{name.slice(0, 1).toUpperCase()}</span>
}

export default function Layout() {
  const { me } = useAuth()
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')

  return (
    <div className="app-shell">
      <div className="orb orb-1" aria-hidden />
      <div className="orb orb-2" aria-hidden />

      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">C</span>
          <span className="brand-text">
            CENNA<em>GAME REWARDS</em>
          </span>
        </Link>

        <nav className="nav-desktop">
          <NavLink to="/" end>
            <Home size={16} /> Trang chủ
          </NavLink>
          <NavLink to="/shop">
            <Gamepad2 size={16} /> Nạp game
          </NavLink>
          {me && (
            <>
              <NavLink to="/orders">
                <Receipt size={16} /> Đơn hàng
              </NavLink>
              <NavLink to="/wallet">
                <Wallet size={16} /> Ví
              </NavLink>
            </>
          )}
          {me?.user.role === 'admin' && (
            <NavLink to="/admin">
              <Shield size={16} /> Admin
            </NavLink>
          )}
        </nav>

        <div className="topbar-right">
          {me ? (
            <>
              <Link to="/wallet" className="balance-chip" title="Số dư khả dụng">
                <Wallet size={15} />
                <strong>{eur(me.balance_cents)}</strong>
              </Link>
              <Link to="/notifications" className="icon-btn" aria-label="Thông báo">
                <Bell size={18} />
                {me.unread_notifications > 0 && (
                  <span className="dot-badge">
                    {me.unread_notifications > 9 ? '9+' : me.unread_notifications}
                  </span>
                )}
              </Link>
              <Link to="/account" className="account-chip">
                <Avatar name={me.user.display_name} src={me.user.avatar} />
                <span>{me.user.display_name}</span>
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="btn ghost small">
                <LogIn size={15} /> Đăng nhập
              </Link>
              <Link to="/register" className="btn small">
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </header>

      <main className={`page ${isAdmin ? 'page-admin' : ''}`}>
        <Outlet />
      </main>

      <footer className="footer">
        <div>
          <strong>CENNA GAME REWARDS</strong>
          <p>
            Hệ thống nạp game và quản lý tài khoản. Kiếm tiền tại Website 2, nạp game tại
            Website 1 với một ví EUR duy nhất.
          </p>
        </div>
        <div className="footer-links">
          <Link to="/shop">Danh mục game</Link>
          <Link to="/orders">Lịch sử mua hàng</Link>
          <Link to="/wallet">Ví tiền</Link>
          <Link to="/account">Hồ sơ</Link>
        </div>
        <p className="footer-note">
          Giao dịch được xử lý phía máy chủ. Dữ liệu cá nhân được bảo vệ theo quy định EU
          (GDPR).
        </p>
      </footer>

      <nav className="tabbar">
        <NavLink to="/" end>
          <Home size={19} />
          <span>Trang chủ</span>
        </NavLink>
        <NavLink to="/shop">
          <Gamepad2 size={19} />
          <span>Nạp game</span>
        </NavLink>
        <NavLink to={me ? '/orders' : '/login'}>
          <Receipt size={19} />
          <span>Đơn hàng</span>
        </NavLink>
        <NavLink to={me ? '/wallet' : '/login'}>
          <Wallet size={19} />
          <span>Ví</span>
        </NavLink>
        <NavLink to={me ? (me.user.role === 'admin' ? '/admin' : '/account') : '/login'}>
          {me?.user.role === 'admin' ? <LayoutDashboard size={19} /> : <User size={19} />}
          <span>{me?.user.role === 'admin' ? 'Admin' : 'Tài khoản'}</span>
        </NavLink>
      </nav>
    </div>
  )
}
