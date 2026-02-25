import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import api from '@/lib/api'
import { useAuth } from '@/lib/authContext'

interface InvitationInfo {
  boardId: string
  boardTitle: string
  invitedBy: string
  email: string
  expiresAt: string
}

export default function InvitationPage() {
  const { token } = useParams<{ token: string }>()
  const { session, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [info, setInfo] = useState<InvitationInfo | null>(null)
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'expired'>('loading')
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    if (!token) return
    api
      .get(`/api/invitations/${token}`)
      .then(({ data }) => {
        setInfo(data)
        setStatus('valid')
      })
      .catch((err) => {
        const code = err.response?.data?.code
        setStatus(code === 'EXPIRED' ? 'expired' : 'invalid')
      })
  }, [token])

  async function handleAccept() {
    if (!token) return
    setAccepting(true)
    try {
      const { data } = await api.post(`/api/invitations/${token}/accept`)
      toast.success(`Vous avez rejoint "${info?.boardTitle}"`)
      navigate(`/board/${data.boardId}`, { replace: true })
    } catch {
      toast.error('Impossible d\'accepter l\'invitation — réessayez')
    } finally {
      setAccepting(false)
    }
  }

  if (status === 'loading' || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (status === 'expired') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8 text-center">
        <h1 className="text-2xl font-bold">Invitation expirée</h1>
        <p className="text-muted-foreground">Ce lien n'est plus valide (durée de vie : 7 jours).</p>
        <Link to="/signup" className="text-primary hover:underline text-sm">
          Créer un compte
        </Link>
      </div>
    )
  }

  if (status === 'invalid' || !info) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8 text-center">
        <h1 className="text-2xl font-bold">Invitation introuvable</h1>
        <p className="text-muted-foreground">Ce lien d'invitation est invalide ou a déjà été utilisé.</p>
        <Link to="/" className="text-primary hover:underline text-sm">
          Retour à l'accueil
        </Link>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-8 bg-background">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div>
          <p className="text-sm text-muted-foreground">
            <strong>{info.invitedBy}</strong> vous invite à rejoindre
          </p>
          <h1 className="text-2xl font-bold mt-1">{info.boardTitle}</h1>
        </div>

        {session ? (
          // Utilisateur connecté — acceptation directe
          <button
            onClick={handleAccept}
            disabled={accepting}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {accepting ? 'Rejoindre…' : 'Rejoindre le board'}
          </button>
        ) : (
          // Utilisateur non connecté — rediriger vers auth avec contexte
          <div className="space-y-3">
            <Link
              to={`/signup?redirect=${encodeURIComponent(`/invitation/${token}`)}`}
              className="block w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity text-center"
            >
              Créer un compte pour rejoindre
            </Link>
            <Link
              to={`/login?redirect=${encodeURIComponent(`/invitation/${token}`)}`}
              className="block w-full rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors text-center"
            >
              J'ai déjà un compte
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
