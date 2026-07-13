import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { account } from '@/lib/appwrite'
import api, { clearAccessToken } from '@/lib/api'
import type { UserDTO } from '@/types/api'

interface AuthContextValue {
  authenticated: boolean
  user: UserDTO | null
  loading: boolean
  /** Appelé après une création de session Appwrite (login/signup/OAuth) pour synchroniser le profil. */
  establishSession: () => Promise<void>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [authenticated, setAuthenticated] = useState(false)
  const [user, setUser] = useState<UserDTO | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Appwrite n'a pas d'équivalent à onAuthStateChange → on résout la session
    // manuellement au montage via account.get() (throw si pas de session).
    account
      .get()
      .then(() => {
        setAuthenticated(true)
        return syncUser()
      })
      .catch(() => {
        setAuthenticated(false)
        setLoading(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function syncUser(): Promise<void> {
    try {
      await api.post('/api/auth/sync')
      const { data } = await api.get<UserDTO>('/api/users/me')
      setUser(data)
    } catch (error) {
      console.error('[AuthProvider] syncUser error:', error)
    } finally {
      setLoading(false)
    }
  }

  async function establishSession(): Promise<void> {
    setAuthenticated(true)
    setLoading(true)
    await syncUser()
  }

  async function refreshUser(): Promise<void> {
    try {
      const { data } = await api.get<UserDTO>('/api/users/me')
      setUser(data)
    } catch (error) {
      console.error('[AuthProvider] refreshUser error:', error)
    }
  }

  async function signOut(): Promise<void> {
    clearAccessToken()
    try {
      await account.deleteSession('current')
    } catch {
      // session déjà absente / expirée — on nettoie l'état local quoi qu'il arrive
    }
    setAuthenticated(false)
    setUser(null)
    queryClient.clear()
    navigate('/', { replace: true })
  }

  return (
    <AuthContext.Provider
      value={{ authenticated, user, loading, establishSession, signOut, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
