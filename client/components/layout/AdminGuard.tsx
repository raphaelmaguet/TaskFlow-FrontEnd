import { Navigate } from 'react-router-dom'
import { useAuth } from '@/lib/authContext'

/**
 * Protège les routes admin.
 * Redirige vers /dashboard si l'utilisateur n'est pas admin.
 * Implémentation complète en ÉPIC-09 (US-09-01).
 */
export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) return null

  if (!user?.isAdmin) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
