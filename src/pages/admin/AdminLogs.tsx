import type { FormEvent } from "react"
import { useEffect, useState } from 'react'
import { BellPlus, Loader2 } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { dt, eur } from '../../lib/format'

type Log = {
  id: number
  actor_email: string | null
  action: string
  target_name: string | null
  target_code: string | null
  detail: string | null
  reason: string | null
  created_at: string
}

type Task = {
  id: number
  task_ref: string
  reward_cents: number
  display_name: string
  user_code: string
  ip: string | null
  created_at: string
}

type Suspicious = {
  failed_logins: Array<{ email: string; attempts: number; last_at: string }>
  partner_events: Array<{ id: number; kind: string; ip: string | null; detail: string | null; created_at: string }>
  active_locks: Array<{
    id: number
    display_name: string
    user_code: string
    reason: string
    duration_label: string
    locked_at: string
    unlock_at: string | null
  }>
}

const TABS = [
  ['logs', 'Nhật ký hệ thống'],
  ['tasks', 'Nhiệm vụ Website 2'],
  ['suspicious', 'Hoạt động đáng ngờ'],
] as const

export default function AdminLogs() {
  const [tab, setTab] = useState<'logs' | 'tasks' | 'suspicious'>('logs')
  const [logs, setLogs] = useState<Log[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [taskTotals, setTaskTotals] = useState({ count: 0, reward_cents: 0 })
  const [suspicious, setSuspicious] = useState<Suspicious | null>(null)
  const [loading, setLoading] = useState(true)

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        if (tab === 'logs') {
          const data = await api<{ logs: Log[] }>('/admin/logs')
          setLogs(data.logs)
        } else if (tab === 'tasks') {
          const data = await api<{ tasks: Task[]; totals: { count: number; reward_cents: number } }>(
            '/admin/tasks'
          )
          setTasks(data.tasks)
          setTaskTotals(data.totals)
        } else {
          const data = await api<Suspicious>('/admin/suspicious')
          setSuspicious(data)
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [tab])

  const broadcast = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await api('/admin/notifications', { method: 'POST', body: { title, body } })
      setTitle('')
      setBody('')
      setMessage('Đã gửi thông báo tới toàn bộ người dùng.')
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Nhật ký hệ thống</h1>
          <p>Ai thao tác gì, khi nào, ảnh hưởng tài khoản nào và lý do.</p>
        </div>
      </header>

      <div className="tabs">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={tab === value ? 'active' : ''}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="center-block">
          <Loader2 className="spin" size={24} />
        </div>
      ) : tab === 'logs' ? (
        <div className="table-wrap panel">
          <table>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Người thực hiện</th>
                <th>Thao tác</th>
                <th>Tài khoản bị ảnh hưởng</th>
                <th>Chi tiết</th>
                <th>Lý do</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{dt(log.created_at)}</td>
                  <td>{log.actor_email || 'Hệ thống'}</td>
                  <td className="mono">{log.action}</td>
                  <td>
                    {log.target_name ? (
                      <>
                        {log.target_name} <span className="mono">#{log.target_code}</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{log.detail || '—'}</td>
                  <td>{log.reason || '—'}</td>
                </tr>
              ))}
              {!logs.length && (
                <tr>
                  <td colSpan={6} className="muted">
                    Chưa có nhật ký.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'tasks' ? (
        <>
          <div className="wallet-cards">
            <div className="wallet-card primary">
              <span>Tổng thưởng đã cộng</span>
              <strong>{eur(taskTotals.reward_cents)}</strong>
            </div>
            <div className="wallet-card">
              <span>Nhiệm vụ hợp lệ</span>
              <strong>{taskTotals.count}</strong>
            </div>
            <div className="wallet-card">
              <span>Đơn giá</span>
              <strong>€0,05</strong>
            </div>
          </div>
          <div className="table-wrap panel">
            <table>
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Mã nhiệm vụ</th>
                  <th>Người dùng</th>
                  <th>User ID</th>
                  <th className="right">Thưởng</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td>{dt(task.created_at)}</td>
                    <td className="mono">{task.task_ref}</td>
                    <td>{task.display_name}</td>
                    <td className="mono">#{task.user_code}</td>
                    <td className="right pos">+{eur(task.reward_cents)}</td>
                    <td className="mono">{task.ip || '—'}</td>
                  </tr>
                ))}
                {!tasks.length && (
                  <tr>
                    <td colSpan={6} className="muted">
                      Chưa có nhiệm vụ nào từ Website 2.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="stack">
          <section className="panel">
            <h2>Đăng nhập sai nhiều lần</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Gmail</th>
                    <th>Số lần sai</th>
                    <th>Lần cuối</th>
                  </tr>
                </thead>
                <tbody>
                  {suspicious?.failed_logins.map((row) => (
                    <tr key={row.email}>
                      <td>{row.email}</td>
                      <td className="neg">{row.attempts}</td>
                      <td>{dt(row.last_at)}</td>
                    </tr>
                  ))}
                  {!suspicious?.failed_logins.length && (
                    <tr>
                      <td colSpan={3} className="muted">
                        Không phát hiện bất thường.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <h2>Sự kiện token bất thường</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Sự kiện</th>
                    <th>IP</th>
                    <th>Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {suspicious?.partner_events.map((event) => (
                    <tr key={event.id}>
                      <td>{dt(event.created_at)}</td>
                      <td className="mono">{event.kind}</td>
                      <td className="mono">{event.ip || '—'}</td>
                      <td>{event.detail || '—'}</td>
                    </tr>
                  ))}
                  {!suspicious?.partner_events.length && (
                    <tr>
                      <td colSpan={4} className="muted">
                        Không phát hiện bất thường.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <h2>Tài khoản đang bị khóa</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Người dùng</th>
                    <th>Lý do</th>
                    <th>Thời hạn</th>
                    <th>Khóa lúc</th>
                    <th>Mở khóa dự kiến</th>
                  </tr>
                </thead>
                <tbody>
                  {suspicious?.active_locks.map((lock) => (
                    <tr key={lock.id}>
                      <td>
                        {lock.display_name} <span className="mono">#{lock.user_code}</span>
                      </td>
                      <td>{lock.reason}</td>
                      <td>{lock.duration_label}</td>
                      <td>{dt(lock.locked_at)}</td>
                      <td>{lock.unlock_at ? dt(lock.unlock_at) : 'Vĩnh viễn'}</td>
                    </tr>
                  ))}
                  {!suspicious?.active_locks.length && (
                    <tr>
                      <td colSpan={5} className="muted">
                        Không có tài khoản bị khóa.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <section className="panel">
        <h2>
          <BellPlus size={17} /> Gửi thông báo toàn hệ thống
        </h2>
        <form onSubmit={broadcast} className="stack-sm">
          <div className="field">
            <label>Tiêu đề</label>
            <input value={title} onChange={(event) => setTitle(event.target.value)} required />
          </div>
          <div className="field">
            <label>Nội dung</label>
            <textarea rows={2} value={body} onChange={(event) => setBody(event.target.value)} />
          </div>
          {message && <p className="alert ok">{message}</p>}
          {error && <p className="alert bad">{error}</p>}
          <button className="btn" type="submit">
            Gửi tới tất cả người dùng
          </button>
        </form>
      </section>
    </div>
  )
}
