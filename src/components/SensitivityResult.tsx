import { Copy, RotateCcw, Save, Shuffle } from 'lucide-react'
import type { Configuration, GeneratorInput, SensitivityKey, SensitivityValues } from '../types'
import { FireButtonControl } from './FireButtonControl'
import { SensitivitySlider } from './SensitivitySlider'

const labels: Record<SensitivityKey, string> = {
  general: 'General', redDot: 'Red Dot', scope2x: '2x Scope',
  scope4x: '4x Scope', sniper: 'Sniper Scope', freeLook: 'Free Look',
}

interface Props {
  input: GeneratorInput
  sensitivities: SensitivityValues
  fireButton: number
  onSensitivityChange: (key: SensitivityKey, value: number) => void
  onFireButtonChange: (value: number) => void
  onCopy: () => void
  onRegenerate: () => void
  onReset: () => void
  onSave: () => void
  saving: boolean
}

export function SensitivityResult(props: Props) {
  return (
    <section className="result-dashboard" aria-live="polite">
      <div className="result-heading">
        <div>
          <span className="section-kicker">Kết quả cấu hình</span>
          <h2>{props.input.model}</h2>
          <p>{props.input.os} · {props.input.category} · <b>{props.input.preference}</b></p>
        </div>
        <div className="result-actions">
          <button type="button" className="icon-button" onClick={props.onCopy} title="Sao chép"><Copy /></button>
          <button type="button" className="icon-button" onClick={props.onRegenerate} title="Tạo lại"><Shuffle /></button>
          <button type="button" className="icon-button" onClick={props.onReset} title="Đặt lại"><RotateCcw /></button>
        </div>
      </div>
      <div className="sensitivity-grid">
        {(Object.keys(props.sensitivities) as SensitivityKey[]).map((key) => (
          <SensitivitySlider key={key} settingKey={key} label={labels[key]} value={props.sensitivities[key]} onChange={props.onSensitivityChange} />
        ))}
      </div>
      <FireButtonControl value={props.fireButton} onChange={props.onFireButtonChange} />
      <button type="button" className="save-button" onClick={props.onSave} disabled={props.saving}>
        <Save size={18} /> {props.saving ? 'ĐANG LƯU...' : 'SAVE CONFIGURATION'}
      </button>
    </section>
  )
}
