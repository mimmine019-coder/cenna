import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { api, getToken, setToken } from '../lib/api'

export type User = {
  id: string
  user_code: string
  email: string
  display_name: string
  avatar: string | null
  role: 'user' | 'admin'
  status: 'active' | 'locked'
  email_verified: boolean
  created_at: string
  last_login_at: string | null
}

export type Me = {
  user: User
  balance_cents: number
  pending_cents: number
  unread_notifications: number
}

type AuthValue = {
  me: Me | null
  loading: boolean
  refresh: () => Promise<void>
  signIn: (token: string) => Promise<void>
  signOut: () => void
  signOutAll: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setMe(null)
      return
    }
    try {
      const data = await api<Me>('/me')
      setMe(data)
    } catch {
      setMe(null)
    }
  }, [])

  useEffect(() => {
    let alive = true
    const boot = async () => {
      if (getToken()) {
        try {
          const data = await api<Me>('/me')
          if (alive) setMe(data)
        } catch {
          if (alive) setMe(null)
        }
      }
      if (alive) setLoading(false)
    }
    boot()

    const onUnauthorized = () => setMe(null)
    window.addEventListener('cenna:unauthorized', onUnauthorized)
    return () => {
      alive = false
      window.removeEventListener('cenna:unauthorized', onUnauthorized)
    }
  }, [])

  const signIn = useCallback(
    async (token: string) => {
      setToken(token)
      await refresh()
    },
    [refresh]
  )

  const signOut = useCallback(() => {
    setToken(null)
    setMe(null)
  }, [])

  const signOutAll = useCallback(async () => {
    await api('/me/logout-all', { method: 'POST' })
    setToken(null)
    setMe(null)
  }, [])

  const value = useMemo(
    () => ({ me, loading, refresh, signIn, signOut, signOutAll }),
    [me, loading, refresh, signIn, signOut, signOutAll]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
