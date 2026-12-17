import { History, Play, Trash2 } from 'lucide-react'
import type { Configuration } from '../types'

interface Props {
  configurations: Configuration[]
  onLoad: (configuration: Configuration) => void
  onDelete: (id: string) => void
  onClear: () => void
}

export function ConfigurationHistory({ configurations, onLoad, onDelete, onClear }: Props) {
  return (
    <section className="history" id="history">
      <div className="section-heading">
        <div><span className="section-kicker">LocalStorage</span><h2>Lịch sử cấu hình</h2></div>
        {configurations.length > 0 && <button type="button" className="text-danger" onClick={onClear}><Trash2 size={16} /> Xóa tất cả</button>}
      </div>
      {configurations.length === 0 ? (
        <div className="empty-history"><History /><p>Chưa có cấu hình nào được lưu.</p></div>
      ) : (
        <div className="history-list">
          {configurations.map((item) => (
            <article className="history-card" key={item.id}>
              <div>
                <strong>{item.model}</strong>
                <span>{item.os} · {item.category} · {item.preference}</span>
                <small>{new Date(item.createdAt).toLocaleString('vi-VN')}</small>
              </div>
              <div className="history-actions">
                <button type="button" aria-label={`Tải ${item.model}`} onClick={() => onLoad(item)}><Play size={16} /> Tải</button>
                <button type="button" aria-label={`Xóa ${item.model}`} onClick={() => onDelete(item.id)}><Trash2 size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
