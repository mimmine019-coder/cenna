import { Minus, Plus } from 'lucide-react'
import type { SensitivityKey } from '../types'

interface Props {
  settingKey: SensitivityKey
  label: string
  value: number
  onChange: (key: SensitivityKey, value: number) => void
}

export function SensitivitySlider({ settingKey, label, value, onChange }: Props) {
  const update = (next: number) => onChange(settingKey, Math.max(0, Math.min(200, next)))
  return (
    <div className="sensitivity-row">
      <div className="setting-head"><label htmlFor={settingKey}>{label}</label><strong>{value}</strong></div>
      <div className="slider-control">
        <button type="button" aria-label={`Giảm ${label}`} onClick={() => update(value - 1)}><Minus /></button>
        <input id={settingKey} type="range" min="0" max="200" value={value} onChange={(event) => update(Number(event.target.value))} />
        <button type="button" aria-label={`Tăng ${label}`} onClick={() => update(value + 1)}><Plus /></button>
      </div>
    </div>
  )
}
