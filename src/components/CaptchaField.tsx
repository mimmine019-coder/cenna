import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { api } from '../lib/api'

type Challenge = { token: string; question: string }

export default function CaptchaField({
  onChange,
}: {
  onChange: (value: { token: string; answer: string }) => void
}) {
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [answer, setAnswer] = useState('')

  const load = async () => {
    const data = await api<Challenge>('/auth/captcha')
    setChallenge(data)
    setAnswer('')
    onChange({ token: data.token, answer: '' })
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="field">
      <label>Xác minh chống bot (CAPTCHA)</label>
      <div className="captcha-row">
        <span className="captcha-question">{challenge?.question || '...'}</span>
        <input
          name="captcha"
          inputMode="numeric"
          placeholder="Kết quả"
          value={answer}
          onChange={(event) => {
            setAnswer(event.target.value)
            onChange({ token: challenge?.token || '', answer: event.target.value })
          }}
          autoComplete="off"
        />
        <button type="button" className="icon-btn" onClick={load} title="Đổi câu hỏi">
          <RefreshCw size={16} />
        </button>
      </div>
    </div>
  )
}
