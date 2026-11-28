import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Loader2, Wallet as WalletIcon } from 'lucide-react'
import { api } from '../lib/api'
import { eur, dt, TX_KIND } from '../lib/format'
import { useAuth } from '../context/AuthContext'

type Tx = {
  id: number
  kind: string
  amount_cents: number
  balance_before: number
  balance_after: number
  reason: string | null
  order_code: string | null
  task_ref: string | null
  created_at: string
  actor_email: string | null
  kind_label: string
}

export default function Wallet() {
  const { me } = useAuth()
  const [data, setData] = useState<{ balance_cents: number; pending_cents: number; transactions: Tx[] } | null>(
    null
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ balance_cents: number; pending_cents: number; transactions: Tx[] }>('/me/wallet')
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  const balance = data?.balance_cents ?? me?.balance_cents ?? 0
  const pending = data?.pending_cents ?? me?.pending_cents ?? 0

  return (
    <div className="stack">
      <header className="page-head">
        <div>
          <h1>Ví tiền</h1>
          <p>Một ví EUR duy nhất dùng chung cho Website 1 và Website 2.</p>
        </div>
        <Link className="btn ghost" to="/shop">
          Nạp game
        </Link>
      </header>

      <div className="wallet-cards">
        <div className="wallet-card primary">
          <span>Số dư khả dụng</span>
          <strong>{eur(balance)}</strong>
          <small>Dùng để thanh toán đơn nạp game</small>
        </div>
        <div className="wallet-card">
          <span>Số dư đang chờ</span>
          <strong>{eur(pending)}</strong>
          <small>Tiền đang giữ cho đơn chờ duyệt / đang xử lý</small>
        </div>
        <div className="wallet-card">
          <span>Quy đổi nhiệm vụ</span>
          <strong>€0,05</strong>
          <small>20 nhiệm vụ hợp lệ = €1,00</small>
        </div>
      </div>

      <div className="panel">
        <h2>Lịch sử giao dịch</h2>
        {loading ? (
          <div className="center-block">
            <Loader2 className="spin" size={24} />
          </div>
        ) : !data?.transactions.length ? (
          <div className="empty-panel">
            <WalletIcon size={32} />
            <p>Chưa có giao dịch nào. Hoàn thành nhiệm vụ tại Website 2 để nhận €0,05.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Loại</th>
                  <th>Nội dung</th>
                  <th className="right">Thay đổi</th>
                  <th className="right">Số dư sau</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((tx) => {
                  const meta = TX_KIND[tx.kind] || { label: tx.kind_label, tone: 'muted' }
                  const positive = tx.amount_cents > 0
                  return (
                    <tr key={tx.id}>
                      <td data-label="Thời gian">{dt(tx.created_at)}</td>
                      <td data-label="Loại">
                        <span className={`badge tone-${meta.tone}`}>{meta.label}</span>
                      </td>
                      <td data-label="Nội dung">
                        {tx.reason || '—'}
                        {tx.order_code && <span className="mono"> · {tx.order_code}</span>}
                        {tx.task_ref && <span className="mono"> · {tx.task_ref}</span>}
                        {tx.actor_email && <span className="muted"> · bởi {tx.actor_email}</span>}
                      </td>
                      <td data-label="Thay đổi" className={`right ${positive ? 'pos' : 'neg'}`}>
                        {positive ? <ArrowUpRight size={14} /> : <ArrowDownLeft size={14} />}
                        {positive ? '+' : ''}
                        {eur(tx.amount_cents)}
                      </td>
                      <td data-label="Số dư sau" className="right strong">
                        {eur(tx.balance_after)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
