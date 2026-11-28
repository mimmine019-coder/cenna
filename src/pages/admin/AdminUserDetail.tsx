import type { FormEvent } from "react"
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BellPlus,
  Loader2,
  Lock,
  Save,
  Unlock,
  Wallet,
} from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { eur, dt, dateOnly } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'
import UserId from '../../components/UserId'
import LockModal from './LockModal'

type Detail = {
  user: {
    id: string
    user_code: string
    display_name: string
    email: string
    role: 'user' | 'admin'
    status: string
    email_verified: boolean
    created_at: string
    avatar: string | null
  }
  balance_cents: number
  pending_cents: number
  orders: Array<{
    id: number
    code: string
    game_name: string
    package_label: string
    amount_cents: number
    status: string
    created_at: string
  }>
  transactions: Array<{
    id: number
    kind: string
    amount_cents: number
    balance_before: number
    balance_after: number
    reason: string | null
    actor_email: string | null
    created_at: string
  }>
  locks: Array<{
    id: number
    reason: string
    duration_label: string
    locked_at: string
    unlock_at: string | null
    unlocked_at: string | null
    locked_by_email: string | null
  }>
  tasks: Array<{ id: number; task_ref: string; reward_cents: number; created_at: string }>
}

export default function AdminUserDetail() {
  const { id } = useParams()
  const [data, setData] = useState<Detail | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showLock, setShowLock] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('user')
  const [verified, setVerified] = useState(false)
  const [profileBusy, setProfileBusy] = useState(false)

  const [mode, setMode] = useState<'add' | 'subtract' | 'set'>('add')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [walletBusy, setWalletBusy] = useState(false)

  const [notifTitle, setNotifTitle] = useState('')
  const [notifBody, setNotifBody] = useState('')

  const load = async () => {
    const detail = await api<Detail>(`/admin/users/${id}`)
    setData(detail)
    setName(detail.user.display_name)
    setEmail(detail.user.email)
    setRole(detail.user.role)
    setVerified(detail.user.email_verified)
    setLoading(false)
  }

  useEffect(() => {
    load().catch(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const activeLock = data?.locks.find((lock) => !lock.unlocked_at && (!lock.unlock_at || new Date(lock.unlock_at) > new Date()))

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    setProfileBusy(true)
    setError('')
    setMessage('')
    try {
      await api(`/admin/users/${id}`, {
        method: 'PATCH',
        body: { display_name: name, email, role, email_verified: verified },
      })
      await load()
      setMessage('Đã lưu thông tin hồ sơ.')
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setProfileBusy(false)
    }
  }

  const adjustWallet = async (event: FormEvent) => {
    event.preventDefault()
    setWalletBusy(true)
    setError('')
    setMessage('')
    try {
      const cents = Math.round(Number(amount.replace(',', '.')) * 100)
      await api(`/admin/users/${id}/wallet`, {
        method: 'POST',
        body: { mode, amount_cents: cents, reason },
      })
      setAmount('')
      setReason('')
      await load()
      setMessage('Đã cập nhật số dư và ghi lịch sử.')
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setWalletBusy(false)
    }
  }

  const unlock = async () => {
    if (!activeLock) return
    try {
      await api(`/admin/locks/${activeLock.id}/unlock`, { method: 'POST' })
      await load()
      setMessage('Đã mở khóa tài khoản.')
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  const sendNotification = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await api('/admin/notifications', {
        method: 'POST',
        body: { user_id: id, title: notifTitle, body: notifBody },
      })
      setNotifTitle('')
      setNotifBody('')
      setMessage('Đã gửi thông báo cho người dùng.')
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  if (loading || !data) {
    return (
      <div className="center-block">
        <Loader2 className="spin" size={26} />
      </div>
    )
  }

  return (
    <div className="stack">
      <Link className="back-link" to="/admin/users">
        <ArrowLeft size={16} /> Danh sách người dùng
      </Link>

      <header className="page-head">
        <div className="user-head">
          {data.user.avatar ? (
            <img className="avatar lg" src={data.user.avatar} alt={data.user.display_name} />
          ) : (
            <span className="avatar lg avatar-fallback">
              {data.user.display_name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <h1>{data.user.display_name}</h1>
            <UserId code={data.user.user_code} compact />
            <p className="muted">
              {data.user.email} · Tham gia {dateOnly(data.user.created_at)}
            </p>
          </div>
        </div>
        <div className="row-actions">
          {activeLock ? (
            <button className="btn" type="button" onClick={unlock}>
              <Unlock size={15} /> Mở khóa ngay
            </button>
          ) : (
            <button className="btn danger" type="button" onClick={() => setShowLock(true)}>
              <Lock size={15} /> Khóa tài khoản
            </button>
          )}
        </div>
      </header>

      {message && <p className="alert ok">{message}</p>}
      {error && <p className="alert bad">{error}</p>}

      <div className="wallet-cards">
        <div className="wallet-card primary">
          <span>Số dư khả dụng</span>
          <strong>{eur(data.balance_cents)}</strong>
        </div>
        <div className="wallet-card">
          <span>Đang chờ / đang xử lý</span>
          <strong>{eur(data.pending_cents)}</strong>
        </div>
        <div className="wallet-card">
          <span>Trạng thái</span>
          <strong className="capitalize">
            {data.user.status === 'active' ? 'Đang hoạt động' : 'Đang bị khóa'}
          </strong>
        </div>
      </div>

      {activeLock && (
        <div className="lock-panel">
          <h3>
            <Lock size={18} /> Tài khoản đang bị khóa
          </h3>
          <dl>
            <div>
              <dt>Lý do</dt>
              <dd>{activeLock.reason}</dd>
            </div>
            <div>
              <dt>Thời hạn</dt>
              <dd>{activeLock.duration_label}</dd>
            </div>
            <div>
              <dt>Bắt đầu</dt>
              <dd>{dt(activeLock.locked_at)}</dd>
            </div>
            <div>
              <dt>Mở khóa dự kiến</dt>
              <dd>{activeLock.unlock_at ? dt(activeLock.unlock_at) : 'Vĩnh viễn'}</dd>
            </div>
            <div>
              <dt>Admin thực hiện</dt>
              <dd>{activeLock.locked_by_email || '—'}</dd>
            </div>
          </dl>
        </div>
      )}

      <div className="admin-grid">
        <section className="panel">
          <h2>Chỉnh sửa hồ sơ</h2>
          <form onSubmit={saveProfile} className="stack-sm">
            <div className="field">
              <label>Tên hiển thị</label>
              <input value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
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
              <label>Vai trò</label>
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="user">Người dùng</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={verified}
                onChange={(event) => setVerified(event.target.checked)}
              />
              Gmail đã xác minh
            </label>
            <button className="btn" type="submit" disabled={profileBusy}>
              {profileBusy ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
              Lưu hồ sơ
            </button>
          </form>
        </section>

        <section className="panel">
          <h2>
            <Wallet size={17} /> Quản lý số dư ví
          </h2>
          <form onSubmit={adjustWallet} className="stack-sm">
            <div className="field">
              <label>Thao tác</label>
              <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
                <option value="add">Cộng tiền</option>
                <option value="subtract">Trừ tiền</option>
                <option value="set">Đặt số dư chính xác</option>
              </select>
            </div>
            <div className="field">
              <label>Số tiền (EUR)</label>
              <input
                inputMode="decimal"
                placeholder="0,05"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Lý do (bắt buộc)</label>
              <textarea
                rows={2}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Ví dụ: Bù thưởng nhiệm vụ bị lỗi ngày 28/11."
                required
              />
            </div>
            <button className="btn" type="submit" disabled={walletBusy}>
              {walletBusy ? <Loader2 size={15} className="spin" /> : <Wallet size={15} />}
              Xác nhận điều chỉnh
            </button>
            <p className="hint">
              Mỗi thao tác đều ghi lại số dư trước, số tiền thay đổi, số dư sau, Admin thực
              hiện, thời gian và lý do.
            </p>
          </form>
        </section>

        <section className="panel">
          <h2>
            <BellPlus size={17} /> Gửi thông báo
          </h2>
          <form onSubmit={sendNotification} className="stack-sm">
            <div className="field">
              <label>Tiêu đề</label>
              <input
                value={notifTitle}
                onChange={(event) => setNotifTitle(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Nội dung</label>
              <textarea
                rows={2}
                value={notifBody}
                onChange={(event) => setNotifBody(event.target.value)}
              />
            </div>
            <button className="btn ghost" type="submit">
              Gửi thông báo
            </button>
          </form>
        </section>
      </div>

      <section className="panel">
        <h2>Lịch sử thay đổi số dư</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Loại</th>
                <th>Lý do</th>
                <th className="right">Trước</th>
                <th className="right">Thay đổi</th>
                <th className="right">Sau</th>
                <th>Admin</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.map((tx) => (
                <tr key={tx.id}>
                  <td>{dt(tx.created_at)}</td>
                  <td className="mono">{tx.kind}</td>
                  <td>{tx.reason || '—'}</td>
                  <td className="right">{eur(tx.balance_before)}</td>
                  <td className={`right ${tx.amount_cents > 0 ? 'pos' : 'neg'}`}>
                    {tx.amount_cents > 0 ? '+' : ''}
                    {eur(tx.amount_cents)}
                  </td>
                  <td className="right strong">{eur(tx.balance_after)}</td>
                  <td>{tx.actor_email || 'Hệ thống'}</td>
                </tr>
              ))}
              {!data.transactions.length && (
                <tr>
                  <td colSpan={7} className="muted">
                    Chưa có giao dịch.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Đơn hàng gần đây</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Trò chơi</th>
                <th>Gói</th>
                <th className="right">Số tiền</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((order) => (
                <tr key={order.id}>
                  <td className="mono">{order.code}</td>
                  <td>{order.game_name}</td>
                  <td>{order.package_label}</td>
                  <td className="right strong">{eur(order.amount_cents)}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td>{dt(order.created_at)}</td>
                </tr>
              ))}
              {!data.orders.length && (
                <tr>
                  <td colSpan={6} className="muted">
                    Chưa có đơn hàng.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="admin-grid">
        <section className="panel">
          <h2>Lịch sử khóa / mở khóa</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Lý do</th>
                  <th>Thời hạn</th>
                  <th>Mở khóa</th>
                </tr>
              </thead>
              <tbody>
                {data.locks.map((lock) => (
                  <tr key={lock.id}>
                    <td>{dt(lock.locked_at)}</td>
                    <td>{lock.reason}</td>
                    <td>{lock.duration_label}</td>
                    <td>{lock.unlocked_at ? dt(lock.unlocked_at) : 'Chưa mở khóa'}</td>
                  </tr>
                ))}
                {!data.locks.length && (
                  <tr>
                    <td colSpan={4} className="muted">
                      Chưa có lần khóa nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>Nhiệm vụ Website 2</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã nhiệm vụ</th>
                  <th className="right">Thưởng</th>
                  <th>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {data.tasks.map((task) => (
                  <tr key={task.id}>
                    <td className="mono">{task.task_ref}</td>
                    <td className="right pos">+{eur(task.reward_cents)}</td>
                    <td>{dt(task.created_at)}</td>
                  </tr>
                ))}
                {!data.tasks.length && (
                  <tr>
                    <td colSpan={3} className="muted">
                      Chưa có nhiệm vụ nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showLock && (
        <LockModal
          userId={data.user.id}
          userName={`${data.user.display_name} (#${data.user.user_code})`}
          onClose={() => setShowLock(false)}
          onDone={async () => {
            setShowLock(false)
            await load()
            setMessage('Đã khóa tài khoản và gửi thông báo cho người dùng.')
          }}
        />
      )}
    </div>
  )
}
