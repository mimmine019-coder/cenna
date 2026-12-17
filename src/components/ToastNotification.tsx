import { CheckCircle2, XCircle } from 'lucide-react'

export function ToastNotification({ message, error = false }: { message: string; error?: boolean }) {
  if (!message) return null
  return (
    <div className={`toast ${error ? 'error' : ''}`} role="status">
      {error ? <XCircle size={18} /> : <CheckCircle2 size={18} />} {message}
    </div>
  )
}
