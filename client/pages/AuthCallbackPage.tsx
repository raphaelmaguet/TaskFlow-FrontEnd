import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/lib/authContext'

/**
 * Route de retour OAuth (Google via Appwrite).
 * Appwrite redirige ici après une connexion réussie (successUrl) : on synchronise
 * le profil puis on redirige vers la cible. En cas d'échec de sync → /login.
 */
export default function AuthCallbackPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { establishSession } = useAuth()
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    const redirect = searchParams.get('redirect') || '/dashboard'
    ;(async () => {
      try {
        await establishSession()
        navigate(redirect, { replace: true })
      } catch {
        navigate('/login', { replace: true })
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  )
}
