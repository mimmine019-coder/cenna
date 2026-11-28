import type { FormEvent, ChangeEvent } from "react"
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  CalendarDays,
  Camera,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Save,
  ShieldOff,
  UserRound,
} from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { dateOnly } from '../lib/format'
import UserId from '../components/UserId'

async function toAvatarDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = dataUrl
  })

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  const min = Math.min(image.width, image.height)
  ctx.drawImage(
    image,
    (image.width - min) / 2,
    (image.height - min) / 2,
    min,
    min,
    0,
    0,
    size,
    size
  )
  return canvas.toDataURL('image/jpeg', 0.85)
}

export default function Account() {
  const { me, refresh, signOut, signOutAll } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)

  const [displayName, setDisplayName] = useState(me?.user.display_name || '')
  const [savingProfile, setSavingProfile] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')

  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [pwdMsg, setPwdMsg] = useState('')
  const [pwdErr, setPwdErr] = useState('')
  const [pwdBusy, setPwdBusy] = useState(false)

  useEffect(() => {
    if (me) setDisplayName(me.user.display_name)
  }, [me?.user.display_name])

  if (!me) return null
  const user = me.user

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    setSavingProfile(true)
    setProfileErr('')
    setProfileMsg('')
    try {
      await api('/me', { method: 'PATCH', body: { display_name: displayName } })
      await refresh()
      setProfileMsg('Đã cập nhật tên hiển thị.')
    } catch (err) {
      setProfileErr((err as ApiError).message)
    } finally {
      setSavingProfile(false)
    }
  }

  const onAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    setProfileErr('')
    setProfileMsg('')
    try {
      const avatar = await toAvatarDataUrl(file)
      await api('/me', { method: 'PATCH', body: { avatar } })
      await refresh()
      setProfileMsg('Đã cập nhật ảnh đại diện.')
    } catch (err) {
      setProfileErr((err as ApiError).message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const changePassword = async (event: FormEvent) => {
    event.preventDefault()
    setPwdBusy(true)
    setPwdErr('')
    setPwdMsg('')
    try {
      const data = await api<{ token: string }>('/me/password', {
        method: 'POST',
        body: { current_password: current, new_password: next },
      })
      localStorage.setItem('cenna.token', data.token)
      setCurrent('')
      setNext('')
      setPwdMsg('Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.')
    } catch (err) {
      setPwdErr((err as ApiError).message)
    } finally {
      setPwdBusy(false)
    }
  }

  const handleLogoutAll = async () => {
    await signOutAll()
    navigate('/login')
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Hồ sơ cá nhân</h1>
          <p>Quản lý tên hiển thị, ảnh đại diện và bảo mật tài khoản.</p>
        </div>
        <span className={`badge ${user.status === 'active' ? 'tone-ok' : 'tone-bad'}`}>
          {user.status === 'active' ? 'Đang hoạt động' : 'Đang bị khóa'}
        </span>
      </header>

      <div className="profile-layout">
        <section className="panel profile-card">
          <div className="avatar-block">
            {user.avatar ? (
              <img className="avatar xl" src={user.avatar} alt={user.display_name} />
            ) : (
              <span className="avatar xl avatar-fallback">
                {user.display_name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <button
              type="button"
              className="btn ghost small"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 size={15} className="spin" /> : <Camera size={15} />}
              Đổi ảnh
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={onAvatar}
            />
          </div>

          <h2>{user.display_name}</h2>
          <UserId code={user.user_code} />

          <dl className="profile-meta">
            <div>
              <dt>
                <Mail size={14} /> Gmail
              </dt>
              <dd>
                {user.email}
                {user.email_verified && (
                  <span className="badge tone-ok">
                    <BadgeCheck size={12} /> Đã xác minh
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt>
                <CalendarDays size={14} /> Ngày đăng ký
              </dt>
              <dd>{dateOnly(user.created_at)}</dd>
            </div>
            <div>
              <dt>
                <UserRound size={14} /> Vai trò
              </dt>
              <dd>{user.role === 'admin' ? 'Admin' : 'Người dùng'}</dd>
            </div>
          </dl>
          <p className="hint">User ID là duy nhất và không thể tự thay đổi.</p>
        </section>

        <div className="stack">
          <section className="panel">
            <h2>Chỉnh sửa hồ sơ</h2>
            <form onSubmit={saveProfile} className="stack-sm">
              <div className="field">
                <label>Tên hiển thị</label>
                <input
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  minLength={2}
                  maxLength={40}
                  required
                />
              </div>
              <div className="field">
                <label>Gmail (không thể tự thay đổi)</label>
                <input value={user.email} disabled />
              </div>
              {profileErr && <p className="alert bad">{profileErr}</p>}
              {profileMsg && <p className="alert ok">{profileMsg}</p>}
              <button className="btn" type="submit" disabled={savingProfile}>
                {savingProfile ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
                Lưu thay đổi
              </button>
            </form>
          </section>

          <section className="panel">
            <h2>Đổi mật khẩu</h2>
            <form onSubmit={changePassword} className="stack-sm">
              <div className="field">
                <label>Mật khẩu hiện tại</label>
                <input
                  type="password"
                  value={current}
                  onChange={(event) => setCurrent(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Mật khẩu mới</label>
                <input
                  type="password"
                  value={next}
                  onChange={(event) => setNext(event.target.value)}
                  minLength={8}
                  required
                />
              </div>
              {pwdErr && <p className="alert bad">{pwdErr}</p>}
              {pwdMsg && <p className="alert ok">{pwdMsg}</p>}
              <button className="btn" type="submit" disabled={pwdBusy}>
                {pwdBusy ? <Loader2 size={15} className="spin" /> : <Lock size={15} />}
                Đổi mật khẩu
              </button>
            </form>
          </section>

          <section className="panel">
            <h2>Phiên đăng nhập</h2>
            <div className="row-actions">
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  signOut()
                  navigate('/login')
                }}
              >
                <LogOut size={15} /> Đăng xuất
              </button>
              <button type="button" className="btn danger" onClick={handleLogoutAll}>
                <ShieldOff size={15} /> Đăng xuất khỏi tất cả thiết bị
              </button>
            </div>
            <p className="hint">
              Đăng xuất khỏi tất cả thiết bị sẽ thu hồi mọi phiên đăng nhập hiện có.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
