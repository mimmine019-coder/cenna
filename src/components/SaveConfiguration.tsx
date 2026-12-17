import { Download } from 'lucide-react'

export function SaveConfiguration({ onSave }: { onSave: () => void }) {
  return <button type="button" className="save-button secondary" onClick={onSave}><Download size={18} /> LƯU CẤU HÌNH</button>
}
