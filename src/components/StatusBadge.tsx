import { ORDER_STATUS } from '../lib/format'

export default function StatusBadge({ status }: { status: string }) {
  const meta = ORDER_STATUS[status] || { label: status, tone: 'muted' }
  return <span className={`badge tone-${meta.tone}`}>{meta.label}</span>
}
