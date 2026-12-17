import type { SensitivityPreference } from '../types'

const options = [
  { value: 'LOW' as const, title: 'Kiểm soát', text: 'Ổn định, chuyển động chậm hơn' },
  { value: 'MEDIUM' as const, title: 'Cân bằng', text: 'Lin hoạt cho khởi đầu chung' },
  { value: 'HIGH' as const, title: 'Phản xạ', text: 'Nhanh và phản hồi mạnh hơn' },
]

export function SensitivityPreferenceSelector({ value, onChange }: { value: SensitivityPreference; onChange: (value: SensitivityPreference) => void }) {
  return (
    <fieldset className="preference-field">
      <legend>Phong cách chơi</legend>
      <div className="preference-grid">
        {options.map((option) => (
          <button type="button" key={option.value} className={value === option.value ? 'active' : ''} onClick={() => onChange(option.value)}>
            <span className="preference-bars">{[1, 2, 3].map((bar) => <i className={bar <= (option.value === 'LOW' ? 1 : option.value === 'MEDIUM' ? 2 : 3) ? 'on' : ''} key={bar} />)}</span>
            <b>{option.value}</b>
            <strong>{option.title}</strong>
            <small>{option.text}</small>
          </button>
        ))}
      </div>
    </fieldset>
  )
}
