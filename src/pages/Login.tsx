import type { FormEvent } from "react"
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, Lock, LogIn, ShieldAlert } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import CaptchaField from '../components/CaptchaField'
import { dt } from '../lib/format'

type LockInfo = {
  reason: string
  locked_at: string
  unlock_at: string | null
  duration_label: string
  locked_by_email: string
}

export default function Login() {
  const { me, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captcha, setCaptcha] = useState({ token: '', answer: '' })
  const [lock, setLock] = useState<LockInfo | null>(null)
  const [unverified, setUnverified] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (me) return <Navigate to={from} replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setLock(null)
    setUnverified('')
    try {
      const data = await api<{ token: string }>('/auth/login', {
        method: 'POST',
        body: {
          email,
          password,
          captcha_token: captcha.token,
          captcha_answer: captcha.answer,
        },
      })
      await signIn(data.token)
      navigate(from, { replace: true })
    } catch (err) {
      const apiError = err as ApiError
      if (apiError.status === 423 && apiError.data.lock) {
        setLock(apiError.data.lock as LockInfo)
      } else if (apiError.data.unverified) {
        setUnverified(String(apiError.data.email || email))
      } else {
        setError(apiError.message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-brand">
          CENNA<span>GAME REWARDS</span>
        </div>
        <h1>Đăng nhập</h1>
        <p className="muted">Một tài khoản dùng cho cả Website 1 và Website 2.</p>

        {lock && (
          <div className="lock-panel">
            <h3>
              <Lock size={18} /> Tài khoản của bạn đã bị khóa.
            </h3>
            <dl>
              <div>
                <dt>Lý do</dt>
                <dd>{lock.reason}</dd>
              </div>
              <div>
                <dt>Bắt đầu</dt>
                <dd>{dt(lock.locked_at)}</dd>
              </div>
              <div>
                <dt>Dự kiến mở khóa</dt>
                <dd>{lock.unlock_at ? dt(lock.unlock_at) : 'Vĩnh viễn'}</dd>
              </div>
              <div>
                <dt>Thời hạn</dt>
                <dd>{lock.duration_label}</dd>
              </div>
            </dl>
            <p className="hint">Liên hệ Admin nếu bạn cho rằng đây là nhầm lẫn.</p>
          </div>
        )}

        {unverified && (
          <div className="alert warn">
            <ShieldAlert size={16} /> Gmail chưa xác minh.
            <Link to="/verify" state={{ email: unverified }}>
              Xác minh ngay
            </Link>
          </div>
        )}

        <div className="field">
          <label>Gmail</label>
          <input
            type="email"
            name="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="ban@gmail.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label>Mật khẩu</label>
          <input
            type="password"
            name="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </div>

        <CaptchaField onChange={setCaptcha} />

        {error && <p className="alert bad">{error}</p>}

        <button className="btn full large" type="submit" disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : <LogIn size={16} />}
          Đăng nhập
        </button>

        <div className="auth-links">
          <Link to="/forgot-password">Quên mật khẩu?</Link>
          <Link to="/register">Chưa có tài khoản? Đăng ký</Link>
        </div>
      </form>
    </div>
  )
}
