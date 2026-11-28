import type { CSSProperties } from "react"
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { eur, vnd } from '../lib/format'
import { useAuth } from '../context/AuthContext'

type Game = {
  id: number
  slug: string
  name: string
  item_label: string
  accent: string
  emoji: string
  tagline: string
}

type Pack = {
  id: number
  vnd: number
  amount_cents: number
  items: number
}

type OrderResult = { code: string; status_label: string }

export default function GameDetail() {
  const { slug } = useParams()
  const { me, refresh } = useAuth()

  const [game, setGame] = useState<Game | null>(null)
  const [packages, setPackages] = useState<Pack[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Pack | null>(null)
  const [playerId, setPlayerId] = useState('')
  const [playerExtra, setPlayerExtra] = useState('')
  const [step, setStep] = useState<'select' | 'confirm' | 'done'>('select')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<OrderResult | null>(null)

  useEffect(() => {
    setLoading(true)
    api<{ game: Game; packages: Pack[] }>(`/games/${slug}`)
      .then((data) => {
        setGame(data.game)
        setPackages(data.packages)
        setSelected(data.packages[0] || null)
      })
      .catch(() => setGame(null))
      .finally(() => setLoading(false))
  }, [slug])

  const balance = me?.balance_cents ?? 0
  const notEnough = useMemo(
    () => Boolean(selected && selected.amount_cents > balance),
    [selected, balance]
  )

  const submit = async () => {
    if (!selected) return
    setBusy(true)
    setError('')
    try {
      const data = await api<{ order: OrderResult; message: string }>('/orders', {
        method: 'POST',
        body: {
          package_id: selected.id,
          player_id: playerId.trim(),
          player_extra: playerExtra.trim(),
        },
      })
      setResult(data.order)
      setStep('done')
      await refresh()
    } catch (err) {
      const apiError = err as ApiError
      setError(apiError.message)
      setStep('select')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="center-block">
        <Loader2 className="spin" size={28} />
      </div>
    )
  }

  if (!game) {
    return (
      <div className="center-block">
        <h2>Không tìm thấy trò chơi</h2>
        <Link className="btn" to="/shop">
          Về danh mục game
        </Link>
      </div>
    )
  }

  if (step === 'done' && result) {
    return (
      <div className="stack narrow">
        <div className="panel success-panel">
          <CheckCircle2 size={44} className="ok-icon" />
          <h1>Đơn hàng đã được gửi</h1>
          <p className="lead">
            “Đơn hàng của bạn đã được gửi. Vui lòng chờ Admin duyệt.”
          </p>
          <div className="summary-grid">
            <div>
              <span>Mã đơn</span>
              <strong>{result.code}</strong>
            </div>
            <div>
              <span>Trạng thái</span>
              <strong>{result.status_label}</strong>
            </div>
            <div>
              <span>Trò chơi</span>
              <strong>{game.name}</strong>
            </div>
            <div>
              <span>Số tiền</span>
              <strong>{eur(selected?.amount_cents || 0)}</strong>
            </div>
          </div>
          <div className="row-actions">
            <Link className="btn" to="/orders">
              Xem lịch sử mua hàng
            </Link>
            <Link className="btn ghost" to="/shop">
              Nạp game khác
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="stack">
      <Link className="back-link" to="/shop">
        <ArrowLeft size={16} /> Danh mục game
      </Link>

      <header className="page-head">
        <div className="game-title" style={{ '--accent': game.accent } as CSSProperties}>
          <span className="game-emoji lg">{game.emoji}</span>
          <div>
            <h1>{game.name}</h1>
            <p>{game.tagline}</p>
          </div>
        </div>
        {me && (
          <div className="balance-chip big">
            <Wallet size={16} />
            <span>Số dư khả dụng</span>
            <strong>{eur(balance)}</strong>
          </div>
        )}
      </header>

      {!me ? (
        <div className="panel">
          <h2>Đăng nhập để đặt đơn</h2>
          <p>Bạn cần đăng nhập và xác minh Gmail trước khi thanh toán bằng số dư ví.</p>
          <div className="row-actions">
            <Link className="btn" to="/login">
              Đăng nhập
            </Link>
            <Link className="btn ghost" to="/register">
              Tạo tài khoản
            </Link>
          </div>
        </div>
      ) : (
        <div className="order-layout">
          <div className="stack">
            <div className="panel">
              <h2>1. Chọn gói nạp</h2>
              <div className="pack-grid">
                {packages.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    className={`pack-card ${selected?.id === pack.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelected(pack)
                      setStep('select')
                    }}
                  >
                    <span className="pack-items">
                      {pack.items.toLocaleString('vi-VN')} {game.item_label}
                    </span>
                    <span className="pack-vnd">{vnd(pack.vnd)}</span>
                    <span className="pack-price">{eur(pack.amount_cents)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel">
              <h2>2. Thông tin người chơi</h2>
              <div className="field">
                <label>ID người chơi / tài khoản game</label>
                <input
                  name="player_id"
                  value={playerId}
                  onChange={(event) => setPlayerId(event.target.value)}
                  placeholder="Ví dụ: 1029384756"
                />
                <small>Kiểm tra kỹ ID — vật phẩm được nạp trực tiếp vào ID này.</small>
              </div>
              <div className="field">
                <label>Thông tin thêm (server / khu vực) — không bắt buộc</label>
                <input
                  name="player_extra"
                  value={playerExtra}
                  onChange={(event) => setPlayerExtra(event.target.value)}
                  placeholder="Ví dụ: VN, server 3"
                />
              </div>
            </div>
          </div>

          <aside className="panel sticky">
            <h2>3. Kiểm tra & thanh toán</h2>
            <div className="summary-list">
              <div>
                <span>Trò chơi</span>
                <strong>{game.name}</strong>
              </div>
              <div>
                <span>Gói nạp</span>
                <strong>
                  {selected ? `${selected.items.toLocaleString('vi-VN')} ${game.item_label}` : '—'}
                </strong>
              </div>
              <div>
                <span>Giá gốc</span>
                <strong>{selected ? vnd(selected.vnd) : '—'}</strong>
              </div>
              <div>
                <span>Thanh toán</span>
                <strong className="grad-text">{selected ? eur(selected.amount_cents) : '—'}</strong>
              </div>
              <div>
                <span>ID người chơi</span>
                <strong>{playerId.trim() || '—'}</strong>
              </div>
              <div>
                <span>Số dư sau khi đặt</span>
                <strong>
                  {selected ? eur(Math.max(balance - selected.amount_cents, 0)) : '—'}
                </strong>
              </div>
            </div>

            {notEnough && (
              <p className="alert">
                <AlertTriangle size={16} /> Số dư không đủ. Hãy làm thêm nhiệm vụ tại
                Website 2 để nhận €0,05 mỗi nhiệm vụ.
              </p>
            )}

            {step === 'select' ? (
              <button
                type="button"
                className="btn full large"
                disabled={!selected || playerId.trim().length < 3 || notEnough}
                onClick={() => setStep('confirm')}
              >
                Kiểm tra thông tin đơn
              </button>
            ) : (
              <div className="confirm-box">
                <p>
                  Xác nhận thanh toán <b>{selected ? eur(selected.amount_cents) : ''}</b> từ
                  số dư ví cho {game.name}?
                </p>
                <div className="row-actions">
                  <button type="button" className="btn" onClick={submit} disabled={busy}>
                    {busy ? <Loader2 size={16} className="spin" /> : <ShieldCheck size={16} />}
                    Thanh toán & gửi đơn
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setStep('select')}
                    disabled={busy}
                  >
                    Quay lại
                  </button>
                </div>
              </div>
            )}

            {error && <p className="alert bad">{error}</p>}

            <p className="hint">
              Đơn sẽ ở trạng thái “Chờ Admin duyệt”. Bạn có thể hủy và được hoàn tiền ngay
              khi đơn chưa được Admin duyệt.
            </p>
          </aside>
        </div>
      )}
    </div>
  )
}
