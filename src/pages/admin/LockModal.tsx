import type { FormEvent } from "react"
import { useState } from 'react'
import { Loader2, Lock } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { LOCK_DURATIONS } from '../../lib/format'

export default function LockModal({
  userId,
  userName,
  onClose,
  onDone,
}: {
  userId: string
  userName: string
  onClose: () => void
  onDone: () => void
}) {
  const [duration, setDuration] = useState('1h')
  const [customMinutes, setCustomMinutes] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api(`/admin/users/${userId}/lock`, {
        method: 'POST',
        body: {
          duration,
          custom_minutes: duration === 'custom' ? Number(customMinutes) : undefined,
          reason,
        },
      })
      onDone()
    } catch (err) {
      setError((err as ApiError).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal" onSubmit={submit}>
        <h2>
          <Lock size={18} /> Khóa tài khoản
        </h2>
        <p className="muted">
          Tài khoản: <b>{userName}</b>
        </p>

        <div className="field">
          <label>Chọn thời gian khóa</label>
          <select value={duration} onChange={(event) => setDuration(event.target.value)}>
            {LOCK_DURATIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
            <option value="custom">Tùy chỉnh (nhập số phút)</option>
          </select>
        </div>

        {duration === 'custom' && (
          <div className="field">
            <label>Thời gian tùy chỉnh (phút)</label>
            <input
              type="number"
              min={1}
              value={customMinutes}
              onChange={(event) => setCustomMinutes(event.target.value)}
              required
            />
          </div>
        )}

        <div className="field">
          <label>Lý do khóa (bắt buộc)</label>
          <textarea
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Ví dụ: Phát hiện nhiều tài khoản cùng IP nhận thưởng bất thường."
            required
          />
        </div>

        {error && <p className="alert bad">{error}</p>}

        <div className="row-actions">
          <button className="btn danger" type="submit" disabled={busy}>
            {busy && <Loader2 size={15} className="spin" />}
            Xác nhận khóa
          </button>
          <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>
            Hủy
          </button>
        </div>
      </form>
    </div>
  )
}
