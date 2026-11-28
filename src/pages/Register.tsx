import type { FormEvent } from "react"
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Loader2, UserPlus } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import CaptchaField from '../components/CaptchaField'

export default function Register() {
  const { me } = useAuth()
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [captcha, setCaptcha] = useState({ token: '', answer: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (me) return <Navigate to="/" replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }
    setBusy(true)
    try {
      const data = await api<{ email: string; dev_code?: string }>('/auth/register', {
        method: 'POST',
        body: {
          display_name: displayName,
          email,
          password,
          captcha_token: captcha.token,
          captcha_answer: captcha.answer,
        },
      })
      navigate('/verify', { state: { email: data.email, dev_code: data.dev_code } })
    } catch (err) {
      setError((err as ApiError).message)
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
        <h1>Đăng ký</h1>
        <p className="muted">
          Tạo tài khoản bằng Gmail. User ID và ví EUR sẽ được tạo tự động.
        </p>

        <div className="field">
          <label>Tên hiển thị</label>
          <input
            name="display_name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="Cenna"
            maxLength={40}
            required
          />
        </div>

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
          <label>Mật khẩu (tối thiểu 8 ký tự)</label>
          <input
            type="password"
            name="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>

        <div className="field">
          <label>Nhập lại mật khẩu</label>
          <input
            type="password"
            name="confirm"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>

        <CaptchaField onChange={setCaptcha} />

        {error && <p className="alert bad">{error}</p>}

        <button className="btn full large" type="submit" disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : <UserPlus size={16} />}
          Tạo tài khoản
        </button>

        <div className="auth-links">
          <Link to="/login">Đã có tài khoản? Đăng nhập</Link>
        </div>
      </form>
    </div>
  )
}
