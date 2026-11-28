import type { CSSProperties } from "react"
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Search } from 'lucide-react'
import { api } from '../lib/api'
import { eur } from '../lib/format'

type Game = {
  id: number
  slug: string
  name: string
  short_name: string
  item_label: string
  accent: string
  emoji: string
  tagline: string
  package_count: number
  from_cents: number
}

export default function Shop() {
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [term, setTerm] = useState('')

  useEffect(() => {
    api<{ games: Game[] }>('/games')
      .then((data) => setGames(data.games))
      .finally(() => setLoading(false))
  }, [])

  const filtered = games.filter((game) =>
    `${game.name} ${game.short_name} ${game.item_label}`
      .toLowerCase()
      .includes(term.trim().toLowerCase())
  )

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Nạp game</h1>
          <p>Chọn trò chơi để xem các gói nạp và thanh toán bằng số dư ví.</p>
        </div>
        <label className="search">
          <Search size={16} />
          <input
            placeholder="Tìm game hoặc vật phẩm..."
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
        </label>
      </header>

      {loading ? (
        <div className="center-block">
          <Loader2 className="spin" size={26} />
        </div>
      ) : (
        <div className="game-grid">
          {filtered.map((game) => (
            <Link
              key={game.id}
              to={`/shop/${game.slug}`}
              className="game-card"
              style={{ '--accent': game.accent } as CSSProperties}
            >
              <span className="game-emoji">{game.emoji}</span>
              <h3>{game.name}</h3>
              <p>{game.tagline}</p>
              <div className="game-meta">
                <span className="badge tone-info">{game.package_count} gói</span>
                <span className="game-from">từ {eur(game.from_cents)}</span>
              </div>
            </Link>
          ))}
          {!filtered.length && <p className="empty">Không tìm thấy trò chơi phù hợp.</p>}
        </div>
      )}
    </div>
  )
}
