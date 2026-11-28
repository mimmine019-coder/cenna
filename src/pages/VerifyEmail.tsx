import type { FormEvent } from "react"
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, MailCheck } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'

export default function VerifyEmail() {
  const location = useLocation()
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const state = (location.state || {}) as { email?: string; dev_code?: string }

  const [email, setEmail] = useState(state.email || '')
  const [code, setCode] = useState('')
  const [devCode, setDevCode] = useState(state.dev_code || '')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data = await api<{ token: string; already?: boolean }>('/auth/verify-email', {
        method: 'POST',
        body: { email, code },
      })
      if (data.token) await signIn(data.token)
      navigate('/', { replace: true })
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setError('')
    setNotice('')
    try {
      const data = await api<{ dev_code?: string }>('/auth/resend-code', {
        method: 'POST',
        body: { email },
      })
      setNotice('Đã gửi mã xác minh mới.')
      if (data.dev_code) setDevCode(data.dev_code)
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-brand">
          CENNA<span>GAME REWARDS</span>
        </div>
        <h1>
          <MailCheck size={22} /> Xác minh Gmail
        </h1>
        <p className="muted">
          Nhập mã 6 số đã gửi tới Gmail của bạn. Mã có hiệu lực 15 phút.
        </p>

        {devCode && (
          <div className="alert info">
            <b>Môi trường phát triển:</b> mã xác minh của bạn là <b>{devCode}</b> (chưa cấu
            hình máy chủ gửi mail).
          </div>
        )}

        <div className="field">
          <label>Gmail</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="field">
          <label>Mã xác minh</label>
          <input
            name="code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="123456"
            inputMode="numeric"
            maxLength={6}
            required
          />
        </div>

        {error && <p className="alert bad">{error}</p>}
        {notice && <p className="alert ok">{notice}</p>}

        <button className="btn full large" type="submit" disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : <MailCheck size={16} />}
          Xác minh Gmail
        </button>

        <div className="auth-links">
          <button type="button" className="link-btn" onClick={resend}>
            Gửi lại mã
          </button>
          <Link to="/login">Quay lại đăng nhập</Link>
        </div>
      </form>
    </div>
  )
}
