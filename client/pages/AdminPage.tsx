/**
 * Back-office admin — gestion des utilisateurs (ÉPIC-09).
 * Accès protégé par AdminGuard (déjà présent dans App.tsx).
 */
import { useState, useEffect, useId } from 'react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import {
  Search, ShieldCheck, ShieldOff, UserCheck, UserX,
  ChevronLeft, ChevronRight, Loader2, Crown,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/authContext'
import { useAdminUsers, useUpdateAdminUser } from '@/hooks/useAdmin'
import type { UserDTO } from '@/types/api'

// ── Badge ─────────────────────────────────────────────────────────────────────

function Badge({ children, variant }: { children: React.ReactNode; variant: 'green' | 'red' | 'blue' | 'gray' | 'purple' }) {
  const classes = {
    green:  'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    red:    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    blue:   'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    gray:   'bg-muted text-muted-foreground',
    purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  }
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium', classes[variant])}>
      {children}
    </span>
  )
}

// ── Skeleton row ──────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="border-b border-border">
      {[1,2,3,4,5,6].map((i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 rounded bg-muted animate-pulse" style={{ width: `${40 + i * 15}px` }} />
        </td>
      ))}
      <td className="px-4 py-3"><div className="h-4 rounded bg-muted animate-pulse w-20" /></td>
    </tr>
  )
}

// ── Composant principal ───────────────────────────────────────────────────────

export default function AdminPage() {
  const { user: me } = useAuth()
  const searchId = useId()

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)

  // Confirm inline pour retirer le rôle admin d'un autre utilisateur
  const [confirmAdminOff, setConfirmAdminOff] = useState<string | null>(null)

  const updateUser = useUpdateAdminUser()

  // Debounce 300 ms
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  const { data, isLoading, isFetching } = useAdminUsers({
    q: debouncedSearch,
    page,
    limit: 20,
  })

  const users = data?.users ?? []
  const totalPages = data?.pages ?? 1
  const total = data?.total ?? 0

  // ── Actions ───────────────────────────────────────────────────────────────

  function toggleActive(user: UserDTO) {
    updateUser.mutate({ id: user.id, isActive: !user.isActive })
  }

  function handleToggleAdmin(user: UserDTO) {
    if (user.isAdmin) {
      // Retrait de droits admin → demande confirmation
      setConfirmAdminOff(user.id)
    } else {
      updateUser.mutate({ id: user.id, isAdmin: true })
    }
  }

  function confirmRemoveAdmin(user: UserDTO) {
    updateUser.mutate({ id: user.id, isAdmin: false })
    setConfirmAdminOff(null)
  }

  function toggleTier(user: UserDTO) {
    const next = user.subscriptionTier === 'free' ? 'pro' : 'free'
    updateUser.mutate({ id: user.id, subscriptionTier: next })
  }

  return (
    <div className="flex flex-col h-full overflow-auto px-4 md:px-8 py-6 space-y-6">

      {/* ── En-tête ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Administration</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Gestion des comptes utilisateurs
            {data && (
              <span className="ml-1 text-muted-foreground/70">— {total} compte{total > 1 ? 's' : ''}</span>
            )}
          </p>
        </div>

        {/* Barre de recherche */}
        <div className="relative w-full md:w-72">
          <label htmlFor={searchId} className="sr-only">Rechercher un utilisateur</label>
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            id={searchId}
            type="search"
            placeholder="Nom ou email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-md border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {isFetching && !isLoading && (
            <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground animate-spin" />
          )}
        </div>
      </div>

      {/* ── Tableau ─────────────────────────────────────────────────────────── */}
      <div className="rounded-md border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-muted-foreground text-xs uppercase tracking-wide">
            <tr>
              <th className="px-4 py-2.5 text-left font-medium">Utilisateur</th>
              <th className="px-4 py-2.5 text-left font-medium">Email</th>
              <th className="px-4 py-2.5 text-left font-medium">Plan</th>
              <th className="px-4 py-2.5 text-left font-medium">Statut</th>
              <th className="px-4 py-2.5 text-left font-medium">Rôle</th>
              <th className="px-4 py-2.5 text-left font-medium">Inscrit le</th>
              <th className="px-4 py-2.5 text-left font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {/* Loading */}
            {isLoading && Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}

            {/* Vide */}
            {!isLoading && users.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                  {debouncedSearch ? `Aucun résultat pour « ${debouncedSearch} »` : 'Aucun utilisateur'}
                </td>
              </tr>
            )}

            {/* Lignes */}
            {!isLoading && users.map((user) => {
              const isMe = user.supabaseId === me?.supabaseId
              const pending = updateUser.isPending && (updateUser.variables as { id: string })?.id === user.id
              const showConfirm = confirmAdminOff === user.id

              return (
                <tr
                  key={user.id}
                  className={cn(
                    'border-b border-border last:border-0 transition-colors',
                    pending ? 'opacity-60' : 'hover:bg-muted/30',
                  )}
                >
                  {/* Nom */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {/* Avatar initiales */}
                      <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0 select-none">
                        {user.name?.charAt(0)?.toUpperCase() ?? '?'}
                      </div>
                      <span className="font-medium truncate max-w-[120px]">{user.name || '(sans nom)'}</span>
                      {isMe && (
                        <span className="text-[10px] text-muted-foreground">(vous)</span>
                      )}
                    </div>
                  </td>

                  {/* Email */}
                  <td className="px-4 py-3 text-muted-foreground truncate max-w-[160px]">
                    {user.email}
                  </td>

                  {/* Plan */}
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleTier(user)}
                      disabled={pending || updateUser.isPending}
                      className="focus:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-full"
                      title="Cliquer pour basculer le plan"
                    >
                      <Badge variant={user.subscriptionTier === 'pro' ? 'purple' : 'gray'}>
                        <Crown className="h-2.5 w-2.5" />
                        {user.subscriptionTier === 'pro' ? 'Pro' : 'Free'}
                      </Badge>
                    </button>
                  </td>

                  {/* Statut actif */}
                  <td className="px-4 py-3">
                    <Badge variant={user.isActive ? 'green' : 'red'}>
                      {user.isActive ? 'Actif' : 'Inactif'}
                    </Badge>
                  </td>

                  {/* Rôle admin */}
                  <td className="px-4 py-3">
                    <Badge variant={user.isAdmin ? 'blue' : 'gray'}>
                      {user.isAdmin ? (
                        <><ShieldCheck className="h-2.5 w-2.5" />Admin</>
                      ) : (
                        'Membre'
                      )}
                    </Badge>
                  </td>

                  {/* Date inscription */}
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    {format(new Date(user.createdAt), 'd MMM yyyy', { locale: fr })}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    {showConfirm ? (
                      /* Confirmation inline retrait admin */
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-destructive font-medium">Confirmer ?</span>
                        <button
                          onClick={() => confirmRemoveAdmin(user)}
                          className="px-2 py-0.5 rounded bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
                        >
                          Oui
                        </button>
                        <button
                          onClick={() => setConfirmAdminOff(null)}
                          className="px-2 py-0.5 rounded bg-muted hover:bg-muted/70 transition-colors"
                        >
                          Non
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Activer / Désactiver */}
                        <button
                          onClick={() => toggleActive(user)}
                          disabled={pending || updateUser.isPending}
                          title={user.isActive ? 'Désactiver le compte' : 'Activer le compte'}
                          className={cn(
                            'inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50 disabled:cursor-not-allowed',
                            user.isActive
                              ? 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400'
                              : 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400',
                          )}
                        >
                          {user.isActive ? (
                            <><UserX className="h-3 w-3" />Désactiver</>
                          ) : (
                            <><UserCheck className="h-3 w-3" />Activer</>
                          )}
                        </button>

                        {/* Accorder / Retirer admin — désactivé pour soi-même */}
                        <button
                          onClick={() => handleToggleAdmin(user)}
                          disabled={isMe || pending || updateUser.isPending}
                          title={
                            isMe
                              ? 'Impossible de modifier votre propre rôle admin'
                              : user.isAdmin
                                ? 'Retirer les droits admin'
                                : 'Accorder les droits admin'
                          }
                          className={cn(
                            'inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-40 disabled:cursor-not-allowed',
                            user.isAdmin
                              ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400'
                              : 'bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/20 dark:text-blue-400',
                          )}
                        >
                          {user.isAdmin ? (
                            <><ShieldOff className="h-3 w-3" />Retirer admin</>
                          ) : (
                            <><ShieldCheck className="h-3 w-3" />Rendre admin</>
                          )}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ───────────────────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {page} sur {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Page précédente"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Pages numérotées (fenêtre ±2 autour de la page courante) */}
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
              .reduce<(number | '...')[]>((acc, p, idx, arr) => {
                if (idx > 0 && typeof arr[idx - 1] === 'number' && (p as number) - (arr[idx - 1] as number) > 1) {
                  acc.push('...')
                }
                acc.push(p)
                return acc
              }, [])
              .map((p, idx) =>
                p === '...' ? (
                  <span key={`ellipsis-${idx}`} className="px-1 text-muted-foreground">…</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p as number)}
                    className={cn(
                      'min-w-[32px] h-8 rounded text-xs font-medium transition-colors',
                      p === page
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-muted',
                    )}
                  >
                    {p}
                  </button>
                ),
              )}

            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Page suivante"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
