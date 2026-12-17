import { ChevronDown, Smartphone } from 'lucide-react'
import { deviceSuggestions } from '../data/deviceSuggestions'
import type { DeviceCategory, OperatingSystem } from '../types'

interface Props {
  os: OperatingSystem
  category: DeviceCategory
  model: string
  onOsChange: (value: OperatingSystem) => void
  onCategoryChange: (value: DeviceCategory) => void
  onModelChange: (value: string) => void
}

export function OperatingSystemSelector({ os, onChange }: { os: OperatingSystem; onChange: (value: OperatingSystem) => void }) {
  return (
    <fieldset className="choice-field">
      <legend>1. Hệ điều hành</legend>
      <div className="segmented">
        {(['iOS', 'Android'] as OperatingSystem[]).map((item) => (
          <button type="button" className={os === item ? 'active' : ''} key={item} onClick={() => onChange(item)}>{item}</button>
        ))}
      </div>
    </fieldset>
  )
}

export function DeviceTypeSelector({ category, onChange }: { category: DeviceCategory; onChange: (value: DeviceCategory) => void }) {
  const types: DeviceCategory[] = ['iPhone', 'iPad', 'Android Phone', 'Android Tablet']
  return (
    <fieldset className="choice-field">
      <legend>2. Loại thiết bị</legend>
      <div className="device-types">
        {types.map((item) => (
          <button type="button" className={category === item ? 'active' : ''} key={item} onClick={() => onChange(item)}>
            <Smartphone size={18} /> {item}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function DeviceModelInput({ model, onChange }: { model: string; onChange: (value: string) => void }) {
  return (
    <label className="model-field">
      <span>3. Tên thiết bị</span>
      <div className="input-wrap">
        <input list="device-suggestions" value={model} maxLength={80} onChange={(event) => onChange(event.target.value)} placeholder="Ví dụ: iPhone 18 Pro" />
        <ChevronDown size={18} />
      </div>
      <datalist id="device-suggestions">{deviceSuggestions.map((item) => <option value={item} key={item} />)}</datalist>
      <small>Bạn có thể nhập bất kỳ model mới hoặc chưa có trong gợi ý.</small>
    </label>
  )
}

export function DeviceForm(props: Props) {
  return (
    <div className="device-form">
      <OperatingSystemSelector os={props.os} onChange={props.onOsChange} />
      <DeviceTypeSelector category={props.category} onChange={props.onCategoryChange} />
      <DeviceModelInput model={props.model} onChange={props.onModelChange} />
    </div>
  )
}
