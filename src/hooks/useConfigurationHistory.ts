import { useEffect, useState } from 'react'
import type { Configuration } from '../types'

const STORAGE_KEY = 'do-nhay-ff-configurations'

export function useConfigurationHistory() {
  const [configurations, setConfigurations] = useState<Configuration[]>([])

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) setConfigurations(JSON.parse(stored) as Configuration[])
    } catch {
      setConfigurations([])
    }
  }, [])

  const persist = (next: Configuration[]) => {
    setConfigurations(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const save = (configuration: Configuration) => persist([configuration, ...configurations])
  const remove = (id: string) => persist(configurations.filter((item) => item.id !== id))
  const clear = () => persist([])

  return { configurations, save, remove, clear }
}
