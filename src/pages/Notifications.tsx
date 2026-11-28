import { useEffect, useState } from 'react'
import { Bell, CheckCheck, Loader2 } from 'lucide-react'
import { api } from '../lib/api'
import { dt } from '../lib/format'
import { useAuth } from '../context/AuthContext'

type Notification = {
  id: number
  title: string
  body: string | null
  read: boolean
  created_at: string
}

export default function Notifications() {
  const { refresh } = useAuth()
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const data = await api<{ notifications: Notification[] }>('/me/notifications')
    setItems(data.notifications)
  }

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const markAll = async () => {
    await api('/me/notifications/read', { method: 'POST' })
    await load()
    await refresh()
  }

  return (
    <div className="stack narrow">
      <header className="page-head">
        <div>
          <h1>Thông báo</h1>
          <p>Cập nhật về đơn hàng, ví tiền và trạng thái tài khoản.</p>
        </div>
        {items.some((item) => !item.read) && (
          <button type="button" className="btn ghost small" onClick={markAll}>
            <CheckCheck size={15} /> Đánh dấu đã đọc
          </button>
        )}
      </header>

      {loading ? (
        <div className="center-block">
          <Loader2 className="spin" size={24} />
        </div>
      ) : !items.length ? (
        <div className="panel empty-panel">
          <Bell size={32} />
          <p>Chưa có thông báo nào.</p>
        </div>
      ) : (
        <div className="notif-list">
          {items.map((item) => (
            <article key={item.id} className={`notif ${item.read ? '' : 'unread'}`}>
              <div className="notif-dot" />
              <div>
                <h3>{item.title}</h3>
                {item.body && <p>{item.body}</p>}
                <span className="muted small">{dt(item.created_at)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
