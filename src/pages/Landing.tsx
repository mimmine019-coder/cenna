import type { CSSProperties } from "react"
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Coins,
  Gamepad2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { api } from '../lib/api'
import { eur } from '../lib/format'
import { useAuth } from '../context/AuthContext'

type Game = {
  id: number
  slug: string
  name: string
  short_name: string
  item_label: string
  accent: string
  emoji: string
  tagline: string
  from_cents: number
}

const PRICE_TABLE = [
  ['20.000đ', '€0,70'],
  ['50.000đ', '€1,76'],
  ['100.000đ', '€3,53'],
  ['200.000đ', '€7,07'],
  ['500.000đ', '€17,67'],
  ['1.000.000đ', '€35,34'],
  ['2.000.000đ', '€70,68'],
  ['5.000.000đ', '€176,71'],
]

export default function Landing() {
  const { me } = useAuth()
  const [games, setGames] = useState<Game[]>([])

  useEffect(() => {
    api<{ games: Game[] }>('/games')
      .then((data) => setGames(data.games))
      .catch(() => setGames([]))
  }, [])

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <span className="pill">
            <Sparkles size={14} /> Website 1 · Nạp game bằng số dư ví
          </span>
          <h1>
            Kiếm tiền tại <span className="grad-text">Website 2</span>.
            <br />
            Nạp game tại <span className="grad-text">Website 1</span>.
          </h1>
          <p className="lead">
            CENNA GAME REWARDS dùng chung một tài khoản, một User ID và một ví EUR cho cả
            hai website. Hoàn thành nhiệm vụ Link4M để nhận €0,05 mỗi nhiệm vụ, rồi dùng
            số dư đó nạp vật phẩm cho 6 tựa game phổ biến.
          </p>

          <div className="hero-actions">
            {me ? (
              <>
                <Link className="btn large" to="/shop">
                  <Gamepad2 size={18} /> Nạp game ngay
                </Link>
                <Link className="btn ghost large" to="/wallet">
                  <Wallet size={18} /> Ví của tôi
                </Link>
              </>
            ) : (
              <>
                <Link className="btn large" to="/register">
                  Tạo tài khoản miễn phí <ArrowRight size={18} />
                </Link>
                <Link className="btn ghost large" to="/login">
                  Đã có tài khoản
                </Link>
              </>
            )}
          </div>

          <div className="hero-stats">
            <div>
              <strong>€0,05</strong>
              <span>mỗi nhiệm vụ hợp lệ</span>
            </div>
            <div>
              <strong>20</strong>
              <span>nhiệm vụ = €1</span>
            </div>
            <div>
              <strong>6</strong>
              <span>tựa game hỗ trợ</span>
            </div>
          </div>
        </div>

        <aside className="hero-card">
          <div className="hero-card-top">
            <span className="live-dot" /> Ví dùng chung
          </div>
          <p className="hero-card-label">Số dư khả dụng</p>
          <p className="hero-card-balance">{eur(me?.balance_cents || 0)}</p>
          <p className="hero-card-pending">
            Đang chờ xử lý: <b>{eur(me?.pending_cents || 0)}</b>
          </p>
          <div className="hero-card-divider" />
          <ul className="hero-card-list">
            <li>
              <Coins size={16} /> +€0,05 mỗi nhiệm vụ Website 2
            </li>
            <li>
              <Wallet size={16} /> Một ví duy nhất, đồng bộ hai website
            </li>
            <li>
              <ShieldCheck size={16} /> Số dư chỉ thay đổi phía máy chủ
            </li>
          </ul>
          {me ? (
            <Link className="btn full" to="/wallet">
              Xem lịch sử giao dịch
            </Link>
          ) : (
            <Link className="btn full" to="/register">
              Bắt đầu kiếm €0,05
            </Link>
          )}
        </aside>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Cách hoạt động</h2>
          <p>Ba bước từ nhiệm vụ đến vật phẩm trong game.</p>
        </div>
        <div className="steps">
          <article className="step-card">
            <span className="step-no">01</span>
            <h3>Làm nhiệm vụ tại Website 2</h3>
            <p>
              Đăng nhập bằng cùng tài khoản, hoàn thành nhiệm vụ Link4M hợp lệ và nhận
              €0,05 cho mỗi nhiệm vụ.
            </p>
          </article>
          <article className="step-card">
            <span className="step-no">02</span>
            <h3>Ví EUR cập nhật tức thì</h3>
            <p>
              Số dư được ghi nhận vào ví chung và đồng bộ ngay sang Website 1. Bạn không
              thể tự sửa số dư.
            </p>
          </article>
          <article className="step-card">
            <span className="step-no">03</span>
            <h3>Nạp game tại Website 1</h3>
            <p>
              Chọn game, chọn gói, nhập ID người chơi và thanh toán bằng số dư. Admin duyệt
              đơn trước khi nạp.
            </p>
          </article>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Danh mục trò chơi</h2>
          <p>Sáu tựa game, giá EUR cố định theo bảng quy đổi.</p>
        </div>
        <div className="game-grid">
          {games.map((game) => (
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
                <span className="badge tone-info">{game.item_label}</span>
                <span className="game-from">từ {eur(game.from_cents)}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section split">
        <div>
          <div className="section-head">
            <h2>Bảng quy đổi giá</h2>
            <p>Giá EUR giữ đúng bảng đã thống nhất, không làm tròn.</p>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Giá gốc VND</th>
                  <th>Giá EUR</th>
                </tr>
              </thead>
              <tbody>
                {PRICE_TABLE.map(([vndPrice, euro]) => (
                  <tr key={vndPrice}>
                    <td>{vndPrice}</td>
                    <td className="strong">{euro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">
            Gói 5.000.000đ chỉ áp dụng cho Delta Force. Không hiển thị gói 5.000đ và
            10.000đ.
          </p>
        </div>

        <div className="rules-card">
          <h3>
            <BadgeCheck size={18} /> Quy tắc ví tiền
          </h3>
          <ul>
            <li>Đơn vị tiền tệ duy nhất: EUR (€).</li>
            <li>20 nhiệm vụ hợp lệ = €1,00.</li>
            <li>Số dư hiển thị cả mục đang chờ và khả dụng.</li>
            <li>Lưu đầy đủ lịch sử cộng, trừ và hoàn tiền.</li>
            <li>Hoàn tiền tự động khi hủy hoặc bị từ chối đơn.</li>
            <li>Website 1 và Website 2 dùng chung một cơ sở dữ liệu.</li>
          </ul>
        </div>
      </section>

      <section className="cta-band">
        <div>
          <h2>Sẵn sàng nạp game bằng số dư của bạn?</h2>
          <p>Đăng ký bằng Gmail, xác minh tài khoản và bắt đầu chỉ trong vài phút.</p>
        </div>
        <Link className="btn large" to={me ? '/shop' : '/register'}>
          {me ? 'Chọn gói nạp' : 'Tạo tài khoản'} <ArrowRight size={18} />
        </Link>
      </section>
    </div>
  )
}
