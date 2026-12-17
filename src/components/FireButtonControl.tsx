import { Minus, Plus } from 'lucide-react'

export function FireButtonControl({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const update = (next: number) => onChange(Math.max(0, Math.min(100, next)))
  return (
    <section className="fire-control">
      <div className="setting-head"><div><span>Kích thước nút bắn</span><small>Điểm khởi đầu; điều chỉnh theo HUD và vị trí ngón tay.</small></div><strong>{value}%</strong></div>
      <div className="fire-slider">
        <button type="button" aria-label="Giảm kích thước nút bắn" onClick={() => update(value - 1)}><Minus /></button>
        <input aria-label="Kích thước nút bắn" type="range" min="0" max="100" value={value} onChange={(event) => update(Number(event.target.value))} />
        <button type="button" aria-label="Tăng kích thước nút bắn" onClick={() => update(value + 1)}><Plus /></button>
      </div>
      <div className="fire-preview" style={{ '--fire-size': `${28 + value * 0.38}px` } as React.CSSProperties}><span /></div>
    </section>
  )
}
