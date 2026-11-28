import type { FormEvent } from "react"
import { useEffect, useState } from 'react'
import { Loader2, Plus, Save } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { eur, vnd } from '../../lib/format'

type Pack = {
  id: number
  vnd: number
  amount_cents: number
  items: number
  active: boolean
}

type Game = {
  id: number
  slug: string
  name: string
  short_name: string
  item_label: string
  accent: string
  emoji: string
  tagline: string | null
  active: boolean
  packages: Pack[]
}

function PackageRow({
  pack,
  onSaved,
}: {
  pack: Pack
  onSaved: () => void
}) {
  const [vndPrice, setVndPrice] = useState(String(pack.vnd))
  const [euro, setEuro] = useState((pack.amount_cents / 100).toFixed(2))
  const [items, setItems] = useState(String(pack.items))
  const [active, setActive] = useState(pack.active)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      await api(`/admin/packages/${pack.id}`, {
        method: 'PATCH',
        body: {
          vnd: Math.round(Number(vndPrice)),
          amount_cents: Math.round(Number(euro.replace(',', '.')) * 100),
          items: Math.round(Number(items)),
          active,
        },
      })
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr>
      <td>
        <input className="inline-input" value={vndPrice} onChange={(e) => setVndPrice(e.target.value)} />
      </td>
      <td>
        <input className="inline-input" value={euro} onChange={(e) => setEuro(e.target.value)} />
      </td>
      <td>
        <input className="inline-input" value={items} onChange={(e) => setItems(e.target.value)} />
      </td>
      <td>
        <label className="check">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Đang bán
        </label>
      </td>
      <td className="right">
        <button type="button" className="btn ghost small" onClick={save} disabled={busy}>
          {busy ? <Loader2 size={14} className="spin" /> : <Save size={14} />} Lưu
        </button>
      </td>
    </tr>
  )
}

export default function AdminCatalog() {
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [newGame, setNewGame] = useState({ slug: '', name: '', short_name: '', item_label: '', emoji: '🎮', accent: '#3b82f6' })
  const [newPack, setNewPack] = useState<Record<number, { vnd: string; euro: string; items: string }>>({})

  const load = async () => {
    const data = await api<{ games: Game[] }>('/admin/catalog')
    setGames(data.games)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const toggleGame = async (game: Game) => {
    setError('')
    try {
      await api(`/admin/games/${game.id}`, { method: 'PATCH', body: { active: !game.active } })
      await load()
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  const addGame = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await api('/admin/games', { method: 'POST', body: newGame })
      setNewGame({ slug: '', name: '', short_name: '', item_label: '', emoji: '🎮', accent: '#3b82f6' })
      await load()
      setMessage('Đã thêm trò chơi mới.')
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  const addPackage = async (gameId: number) => {
    const form = newPack[gameId]
    if (!form) return
    setError('')
    setMessage('')
    try {
      await api('/admin/packages', {
        method: 'POST',
        body: {
          game_id: gameId,
          vnd: Math.round(Number(form.vnd)),
          amount_cents: Math.round(Number(form.euro.replace(',', '.')) * 100),
          items: Math.round(Number(form.items)),
        },
      })
      setNewPack((prev) => ({ ...prev, [gameId]: { vnd: '', euro: '', items: '' } }))
      await load()
      setMessage('Đã thêm gói nạp.')
    } catch (err) {
      setError((err as ApiError).message)
    }
  }

  if (loading) {
    return (
      <div className="center-block">
        <Loader2 className="spin" size={26} />
      </div>
    )
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Danh mục game & gói nạp</h1>
          <p>Chỉnh giá EUR, số lượng vật phẩm và trạng thái mở bán của từng gói.</p>
        </div>
      </header>

      {message && <p className="alert ok">{message}</p>}
      {error && <p className="alert bad">{error}</p>}

      {games.map((game) => (
        <section key={game.id} className="panel">
          <div className="panel-head">
            <h2>
              <span className="game-emoji sm">{game.emoji}</span> {game.name}
              <span className="muted small"> · /{game.slug}</span>
            </h2>
            <button
              type="button"
              className={`btn small ${game.active ? 'ghost' : ''}`}
              onClick={() => toggleGame(game)}
            >
              {game.active ? 'Tạm ẩn' : 'Mở bán'}
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Giá VND</th>
                  <th>Giá EUR (€)</th>
                  <th>Số lượng {game.item_label}</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {game.packages.map((pack) => (
                  <PackageRow key={pack.id} pack={pack} onSaved={load} />
                ))}
              </tbody>
            </table>
          </div>

          <div className="inline-form">
            <input
              placeholder="VND"
              value={newPack[game.id]?.vnd || ''}
              onChange={(e) =>
                setNewPack((prev) => ({
                  ...prev,
                  [game.id]: { ...(prev[game.id] || { vnd: '', euro: '', items: '' }), vnd: e.target.value },
                }))
              }
            />
            <input
              placeholder="EUR"
              value={newPack[game.id]?.euro || ''}
              onChange={(e) =>
                setNewPack((prev) => ({
                  ...prev,
                  [game.id]: { ...(prev[game.id] || { vnd: '', euro: '', items: '' }), euro: e.target.value },
                }))
              }
            />
            <input
              placeholder={`Số lượng ${game.item_label}`}
              value={newPack[game.id]?.items || ''}
              onChange={(e) =>
                setNewPack((prev) => ({
                  ...prev,
                  [game.id]: { ...(prev[game.id] || { vnd: '', euro: '', items: '' }), items: e.target.value },
                }))
              }
            />
            <button type="button" className="btn ghost small" onClick={() => addPackage(game.id)}>
              <Plus size={14} /> Thêm gói
            </button>
          </div>

          <p className="hint">
            Gói hiện có: {game.packages.filter((p) => p.active).length} đang bán · giá từ{' '}
            {game.packages.length
              ? eur(Math.min(...game.packages.map((p) => p.amount_cents)))
              : '—'}{' '}
            · cao nhất {game.packages.length ? vnd(Math.max(...game.packages.map((p) => p.vnd))) : '—'}
          </p>
        </section>
      ))}

      <section className="panel">
        <h2>
          <Plus size={17} /> Thêm trò chơi
        </h2>
        <form className="inline-form" onSubmit={addGame}>
          <input
            placeholder="slug (vd: pubg)"
            value={newGame.slug}
            onChange={(e) => setNewGame({ ...newGame, slug: e.target.value })}
            required
          />
          <input
            placeholder="Tên game"
            value={newGame.name}
            onChange={(e) => setNewGame({ ...newGame, name: e.target.value })}
            required
          />
          <input
            placeholder="Tên ngắn"
            value={newGame.short_name}
            onChange={(e) => setNewGame({ ...newGame, short_name: e.target.value })}
            required
          />
          <input
            placeholder="Đơn vị vật phẩm"
            value={newGame.item_label}
            onChange={(e) => setNewGame({ ...newGame, item_label: e.target.value })}
            required
          />
          <input
            placeholder="Emoji"
            value={newGame.emoji}
            onChange={(e) => setNewGame({ ...newGame, emoji: e.target.value })}
          />
          <button className="btn small" type="submit">
            Thêm game
          </button>
        </form>
      </section>
    </div>
  )
}
