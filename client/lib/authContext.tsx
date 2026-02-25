import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import api from '@/lib/api'
import type { UserDTO } from '@/types/api'

interface AuthContextValue {
  session: Session | null
  user: UserDTO | null
  loading: boolean
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<UserDTO | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Initialisation : récupère la session existante
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) syncUser()
      else setLoading(false)
    })

    // Écoute les changements d'état (connexion, déconnexion, refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) {
        syncUser()
      } else {
        setUser(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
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

  async function refreshUser(): Promise<void> {
    try {
      const { data } = await api.get<UserDTO>('/api/users/me')
      setUser(data)
    } catch (error) {
      console.error('[AuthProvider] refreshUser error:', error)
    }
  }

  async function signOut(): Promise<void> {
    await supabase.auth.signOut()
    setSession(null)
    setUser(null)
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <AuthContext.Provider value={{ session, user, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
