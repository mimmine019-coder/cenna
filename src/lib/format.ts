export const eur = (cents: number) =>
  `€${(Number(cents || 0) / 100).toFixed(2).replace('.', ',')}`

export const vnd = (value: number) => `${Number(value || 0).toLocaleString('vi-VN')}đ`

export const dt = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('vi-VN', {
        hour12: false,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

export const dateOnly = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('vi-VN') : '—'

export const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: 'Chờ Admin duyệt', tone: 'warn' },
  processing: { label: 'Đang xử lý', tone: 'info' },
  success: { label: 'Thành công', tone: 'ok' },
  rejected: { label: 'Đã từ chối', tone: 'bad' },
  cancelled: { label: 'Đã hủy', tone: 'muted' },
  failed: { label: 'Thất bại', tone: 'bad' },
}

export const TX_KIND: Record<string, { label: string; tone: string }> = {
  reward: { label: 'Thưởng nhiệm vụ', tone: 'ok' },
  purchase: { label: 'Thanh toán đơn', tone: 'info' },
  refund: { label: 'Hoàn tiền', tone: 'warn' },
  admin_adjust: { label: 'Admin điều chỉnh', tone: 'muted' },
}

export const LOCK_DURATIONS = [
  { value: '1m', label: '1 phút' },
  { value: '5m', label: '5 phút' },
  { value: '30m', label: '30 phút' },
  { value: '1h', label: '1 giờ' },
  { value: '6h', label: '6 giờ' },
  { value: '12h', label: '12 giờ' },
  { value: '1d', label: '1 ngày' },
  { value: '3d', label: '3 ngày' },
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: 'forever', label: 'Khóa vĩnh viễn' },
]
