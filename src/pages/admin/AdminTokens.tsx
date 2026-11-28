import type { FormEvent } from "react"
import { useEffect, useState } from 'react'
import { Check, Copy, KeyRound, Loader2, Plus, RefreshCw, ShieldX } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { dt } from '../../lib/format'

type Token = {
  id: number
  name: string
  prefix: string
  created_at: string
  expires_at: string | null
  revoked_at: string | null
  last_used_at: string | null
  last_used_ip: string | null
  created_by_email: string | null
  status: 'active' | 'expired' | 'revoked'
}

type Event = {
  id: number
  kind: string
  ip: string | null
  user_agent: string | null
  detail: string | null
  created_at: string
  token_name: string | null
}

const KIND_LABEL: Record<string, string> = {
  authorized: 'Kết nối hợp lệ',
  invalid_token: 'Token không tồn tại',
  revoked_token: 'Token đã thu hồi',
  expired_token: 'Token hết hạn',
  missing_token: 'Thiếu token',
}

export default function AdminTokens() {
  const [tokens, setTokens] = useState<Token[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [adminEmail, setAdminEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('Website 2')
  const [days, setDays] = useState('90')
  const [issued, setIssued] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const data = await api<{ tokens: Token[]; events: Event[]; admin_email: string }>(
      '/admin/tokens'
    )
    setTokens(data.tokens)
    setEvents(data.events)
    setAdminEmail(data.admin_email)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setIssued('')
    try {
      const data = await api<{ token: string }>('/admin/tokens', {
        method: 'POST',
        body: { name, expires_in_days: Number(days) || 90 },
      })
      setIssued(data.token)
      await load()
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (id: number) => {
    setError('')
    try {
      await api(`/admin/tokens/${id}/revoke`, { method: 'POST' })
      await load()
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  const replace = async (id: number) => {
    setError('')
    setIssued('')
    try {
      const data = await api<{ token: string }>(`/admin/tokens/${id}/replace`, {
        method: 'POST',
      })
      setIssued(data.token)
      await load()
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  const copy = async () => {
    await navigator.clipboard.writeText(issued)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Token Management</h1>
          <p>
            Token kết nối Website 1 và Website 2. Gmail quản trị chính thức:{' '}
            <b>{adminEmail || 'mimmine019@gmail.com'}</b>
          </p>
        </div>
      </header>

      {error && <p className="alert bad">{error}</p>}

      <section className="panel">
        <h2>
          <Plus size={17} /> Tạo token kết nối
        </h2>
        <form className="inline-form" onSubmit={create}>
          <input
            placeholder="Tên token"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <input
            placeholder="Hết hạn sau (ngày)"
            inputMode="numeric"
            value={days}
            onChange={(event) => setDays(event.target.value)}
          />
          <button className="btn" type="submit" disabled={busy}>
            {busy ? <Loader2 size={15} className="spin" /> : <KeyRound size={15} />}
            Tạo token
          </button>
        </form>

        {issued && (
          <div className="alert info token-reveal">
            <div>
              <b>Token mới (chỉ hiển thị một lần):</b>
              <code>{issued}</code>
            </div>
            <button type="button" className="btn ghost small" onClick={copy}>
              {copied ? <Check size={14} /> : <Copy size={14} />} Sao chép
            </button>
          </div>
        )}
        <p className="hint">
          Token được băm (SHA-256) trước khi lưu — hệ thống không hiển thị lại token đầy đủ.
          Token chỉ dùng để xác thực kết nối, không thể tự thay đổi số dư ví.
        </p>
      </section>

      <section className="panel">
        <h2>Token đang quản lý</h2>
        {loading ? (
          <div className="center-block">
            <Loader2 className="spin" size={22} />
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Tiền tố</th>
                  <th>Trạng thái</th>
                  <th>Tạo lúc</th>
                  <th>Hết hạn</th>
                  <th>Dùng gần nhất</th>
                  <th>IP</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr key={token.id}>
                    <td>{token.name}</td>
                    <td className="mono">{token.prefix}…</td>
                    <td>
                      <span
                        className={`badge ${
                          token.status === 'active'
                            ? 'tone-ok'
                            : token.status === 'expired'
                              ? 'tone-warn'
                              : 'tone-bad'
                        }`}
                      >
                        {token.status === 'active'
                          ? 'Đang hoạt động'
                          : token.status === 'expired'
                            ? 'Hết hạn'
                            : 'Đã thu hồi'}
                      </span>
                    </td>
                    <td>{dt(token.created_at)}</td>
                    <td>{token.expires_at ? dt(token.expires_at) : 'Không giới hạn'}</td>
                    <td>{token.last_used_at ? dt(token.last_used_at) : 'Chưa dùng'}</td>
                    <td className="mono">{token.last_used_ip || '—'}</td>
                    <td>
                      <div className="mini-actions">
                        {!token.revoked_at && (
                          <button
                            type="button"
                            className="btn danger small"
                            onClick={() => revoke(token.id)}
                          >
                            <ShieldX size={14} /> Thu hồi
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn ghost small"
                          onClick={() => replace(token.id)}
                        >
                          <RefreshCw size={14} /> Thay thế
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!tokens.length && (
                  <tr>
                    <td colSpan={8} className="muted">
                      Chưa có token nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Kết nối & cảnh báo bảo mật</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Token</th>
                <th>Sự kiện</th>
                <th>IP</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>{dt(event.created_at)}</td>
                  <td>{event.token_name || '—'}</td>
                  <td>
                    <span
                      className={`badge ${
                        event.kind === 'authorized' ? 'tone-ok' : 'tone-bad'
                      }`}
                    >
                      {KIND_LABEL[event.kind] || event.kind}
                    </span>
                  </td>
                  <td className="mono">{event.ip || '—'}</td>
                  <td>{event.detail || '—'}</td>
                </tr>
              ))}
              {!events.length && (
                <tr>
                  <td colSpan={5} className="muted">
                    Chưa có kết nối nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Tích hợp Website 2</h2>
        <p className="muted">
          Website 2 gọi API phía máy chủ (không gọi từ trình duyệt) để cộng €0,05 cho mỗi
          nhiệm vụ hợp lệ. Mỗi <code>task_ref</code> chỉ được cộng một lần.
        </p>
        <pre className="code-block">{`POST /api/partner/tasks/reward
x-partner-token: cnn_xxxxxxxxxxxxxxxx
content-type: application/json

{
  "user": "#CN102938",
  "task_ref": "link4m-2026-11-28-001"
}

→ 201 { "ok": true, "reward_cents": 5, "balance_cents": 125 }`}</pre>
        <pre className="code-block">{`GET /api/partner/users/%23CN102938
x-partner-token: cnn_xxxxxxxxxxxxxxxx

→ 200 { "user": { ... }, "balance_cents": 125 }`}</pre>
        <p className="hint">
          Tài khoản, User ID, ví, lịch sử giao dịch và xác thực dùng chung một cơ sở dữ liệu
          trung tâm cho cả hai website.
        </p>
      </section>
    </div>
  )
}
