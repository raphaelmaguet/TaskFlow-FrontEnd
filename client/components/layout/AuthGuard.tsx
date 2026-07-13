import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/authContext'

/**
 * Protège les routes authentifiées.
 * - Redirige vers /login?redirect=<url> si pas de session.
 * - Après connexion, redirige vers l'URL d'origine.
 */
export default function AuthGuard({ children }: { children?: React.ReactNode }) {
  const { authenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!authenticated) {
    // Encode l'URL actuelle pour redirection après connexion
    const redirectTo = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirectTo}`} replace />
  }

  return children ? <>{children}</> : <Outlet />
}
