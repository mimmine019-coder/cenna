import type { FormEvent } from "react"
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, KeyRound } from 'lucide-react'
import { api, ApiError } from '../lib/api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [devCode, setDevCode] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const data = await api<{ message: string; dev_code?: string }>('/auth/forgot', {
        method: 'POST',
        body: { email },
      })
      setMessage(data.message)
      if (data.dev_code) setDevCode(data.dev_code)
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
          <KeyRound size={22} /> Quên mật khẩu
        </h1>
        <p className="muted">Nhập Gmail đã đăng ký để nhận mã đặt lại mật khẩu.</p>

        <div className="field">
          <label>Gmail</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        {message && <p className="alert ok">{message}</p>}
        {devCode && (
          <div className="alert info">
            <b>Môi trường phát triển:</b> mã đặt lại của bạn là <b>{devCode}</b>.
          </div>
        )}
        {error && <p className="alert bad">{error}</p>}

        <button className="btn full large" type="submit" disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : <KeyRound size={16} />}
          Gửi mã đặt lại
        </button>

        {devCode && (
          <Link className="btn ghost full" to="/reset-password" state={{ email, code: devCode }}>
            Nhập mã và đặt lại mật khẩu
          </Link>
        )}

        <div className="auth-links">
          <Link to="/login">Quay lại đăng nhập</Link>
        </div>
      </form>
    </div>
  )
}
