import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

export default function UserId({
  code,
  compact = false,
}: {
  code: string
  compact?: boolean
}) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    const value = `#${code}`
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const area = document.createElement('textarea')
      area.value = value
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      document.body.removeChild(area)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <span className={`uid ${compact ? 'uid-compact' : ''}`}>
      <span>
        User ID: <b>#{code}</b>
      </span>
      <button type="button" className="copy-btn" onClick={copy} title="Sao chép User ID">
        {copied ? <Check size={13} /> : <Copy size={13} />}
        <span className="sr-only">Sao chép User ID</span>
      </button>
    </span>
  )
}
