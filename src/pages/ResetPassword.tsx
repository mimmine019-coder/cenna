import type { FormEvent } from "react"
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, KeyRound } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'

export default function ResetPassword() {
  const location = useLocation()
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const state = (location.state || {}) as { email?: string; code?: string }

  const [email, setEmail] = useState(state.email || '')
  const [code, setCode] = useState(state.code || '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }
    setBusy(true)
    try {
      const data = await api<{ token: string }>('/auth/reset', {
        method: 'POST',
        body: { email, code, password },
      })
      await signIn(data.token)
      navigate('/', { replace: true })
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
        <h1>
          <KeyRound size={22} /> Đặt lại mật khẩu
        </h1>

        <div className="field">
          <label>Gmail</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>Mã đặt lại</label>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            maxLength={6}
            required
          />
        </div>
        <div className="field">
          <label>Mật khẩu mới</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </div>
        <div className="field">
          <label>Nhập lại mật khẩu mới</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            minLength={8}
            required
          />
        </div>

        {error && <p className="alert bad">{error}</p>}

        <button className="btn full large" type="submit" disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : <KeyRound size={16} />}
          Đặt lại mật khẩu
        </button>

        <div className="auth-links">
          <Link to="/login">Quay lại đăng nhập</Link>
        </div>
      </form>
    </div>
  )
}
