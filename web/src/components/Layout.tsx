import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_SECTIONS = [
  { id: 'tao-do-nhay', label: 'Tạo độ nhạy' },
  { id: 'thiet-bi', label: 'Thiết bị' },
  { id: 'hud', label: 'HUD & nút bắn' },
  { id: 'huong-dan', label: 'Hướng dẫn' },
  { id: 'faq', label: 'FAQ' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const goToSection = (id: string): void => {
    setMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 140);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goHome = (): void => {
    setMenuOpen(false);
    if (location.pathname !== '/') navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = (): void => {
    setMenuOpen(false);
    void logout().then(() => navigate('/'));
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#noi-dung">
        Bỏ qua điều hướng
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" onClick={goHome} aria-label="ĐỎ NHẠY FF — trang chủ">
            <span className="brand-mark" aria-hidden="true">
              FF
            </span>
            <span className="brand-text">
              ĐỎ NHẠY<span className="brand-accent">FF</span>
            </span>
          </Link>

          <nav className={`site-nav${menuOpen ? ' is-open' : ''}`} aria-label="Điều hướng chính">
            <button type="button" className="nav-link" onClick={goHome}>
              Trang chủ
            </button>
            {NAV_SECTIONS.map((section) => (
              <button key={section.id} type="button" className="nav-link" onClick={() => goToSection(section.id)}>
                {section.label}
              </button>
            ))}
            <div className="nav-mobile-actions">
              {user ? (
                <>
                  {user.role === 'admin' && (
                    <Link className="nav-link" to="/admin" onClick={() => setMenuOpen(false)}>
                      Admin dashboard
                    </Link>
                  )}
                  <Link className="nav-link" to="/tai-khoan" onClick={() => setMenuOpen(false)}>
                    Tài khoản của tôi
                  </Link>
                  <button type="button" className="nav-link" onClick={handleLogout}>
                    Đăng xuất
                  </button>
                </>
              ) : (
                <>
                  <Link className="nav-link" to="/dang-nhap" onClick={() => setMenuOpen(false)}>
                    Đăng nhập
                  </Link>
                  <Link className="nav-link" to="/dang-ky" onClick={() => setMenuOpen(false)}>
                    Đăng ký
                  </Link>
                </>
              )}
            </div>
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link className="btn btn-ghost btn-sm header-only-desktop" to="/admin">
                    Admin
                  </Link>
                )}
                <Link className="btn btn-ghost btn-sm header-only-desktop" to="/tai-khoan">
                  {user.displayName}
                </Link>
                <button type="button" className="btn btn-quiet btn-sm header-only-desktop" onClick={handleLogout}>
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-ghost btn-sm header-only-desktop" to="/dang-nhap">
                  Đăng nhập
                </Link>
                <Link className="btn btn-primary btn-sm header-only-desktop" to="/dang-ky">
                  Đăng ký
                </Link>
              </>
            )}
            <button
              type="button"
              className="menu-toggle"
              aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <main id="noi-dung">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="brand-mark" aria-hidden="true">
              FF
            </span>
            <div>
              <strong>ĐỎ NHẠY FF</strong>
              <p>Công cụ tạo độ nhạy Free Fire theo thiết bị. Không liên kết chính thức với Garena.</p>
            </div>
          </div>
          <div className="footer-links">
            <button type="button" className="nav-link" onClick={() => goToSection('huong-dan')}>
              Hướng dẫn
            </button>
            <button type="button" className="nav-link" onClick={() => goToSection('faq')}>
              Câu hỏi thường gặp
            </button>
            <Link className="nav-link" to="/tai-khoan">
              Tài khoản
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
