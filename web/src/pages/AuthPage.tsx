import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/api';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export default function AuthPage({ mode }: AuthPageProps) {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';

  if (!loading && user) return <Navigate to="/tai-khoan" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isLogin) await login(email.trim(), password);
      else await register(email.trim(), password, displayName.trim());
      navigate('/tai-khoan');
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <span className="eyebrow">{isLogin ? 'ĐĂNG NHẬP' : 'TẠO TÀI KHOẢN'}</span>
        <h1>{isLogin ? 'Chào mừng trở lại' : 'Bắt đầu lưu cấu hình'}</h1>
        <p className="auth-sub">
          {isLogin
            ? 'Đăng nhập để xem lại lịch sử tạo độ nhạy và cấu hình đã lưu.'
            : 'Tài khoản giúp bạn lưu cấu hình và xem lại lịch sử. Tạo độ nhạy cơ bản vẫn dùng được khi chưa đăng nhập.'}
        </p>

        <form className="auth-form" onSubmit={(event) => void submit(event)}>
          {!isLogin && (
            <div className="field">
              <label className="field-label" htmlFor="displayName">
                Tên hiển thị
              </label>
              <input
                id="displayName"
                className="input"
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
                minLength={2}
                maxLength={40}
                autoComplete="nickname"
              />
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className="input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="password">
              Mật khẩu
            </label>
            <input
              id="password"
              className="input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={isLogin ? 1 : 8}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
            {!isLogin && <p className="hint">Tối thiểu 8 ký tự.</p>}
          </div>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Đang xử lý…' : isLogin ? 'Đăng nhập' : 'Tạo tài khoản'}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin ? (
            <>
              Chưa có tài khoản? <Link to="/dang-ky">Đăng ký</Link>
            </>
          ) : (
            <>
              Đã có tài khoản? <Link to="/dang-nhap">Đăng nhập</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
