import { Link, Outlet } from 'react-router-dom'
import { Sun, Moon, Monitor } from 'lucide-react'
import { useAuth } from '@/lib/authContext'
import { useUIStore } from '@/stores/uiStore'
import { useThemeStore, type Theme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

const THEME_OPTIONS: { value: Theme; icon: React.ElementType; label: string }[] = [
  { value: 'light', icon: Sun, label: 'Clair' },
  { value: 'system', icon: Monitor, label: 'Système' },
  { value: 'dark', icon: Moon, label: 'Sombre' },
]

function ThemeToggle() {
  const { theme, setTheme } = useThemeStore()
  return (
    <div className="flex items-center bg-muted rounded-lg p-0.5 gap-0.5">
      {THEME_OPTIONS.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          title={label}
          className={cn(
            'p-1.5 rounded-md transition-colors',
            theme === value
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
          aria-label={label}
        >
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  )
}

/**
 * Layout principal des pages authentifiées.
 * Header simplifié — sidebar et nav complète ajoutées en ÉPIC-03.
 */
export default function AppLayout() {
  const { user, signOut } = useAuth()
  const wsStatus = useUIStore((s) => s.wsStatus)

  async function handleSignOut() {
    await signOut()
  }

  return (
    <div className="min-h-screen bg-background flex flex-col h-screen">
      {/* Bandeau WebSocket déconnecté (FR39) */}
      {wsStatus === 'reconnecting' && (
        <div className="bg-yellow-500 text-white text-center text-sm py-1.5 px-4 z-50">
          Reconnexion en cours…
        </div>
      )}
      {wsStatus === 'disconnected' && user && (
        <div className="bg-destructive text-destructive-foreground text-center text-sm py-1.5 px-4 z-50">
          Connexion perdue — certaines modifications pourraient ne pas être synchronisées.
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="flex items-center justify-between h-14 px-4 max-w-screen-2xl mx-auto">
          {/* Logo */}
          <Link to="/dashboard" className="font-bold text-lg text-primary">
            TaskFlow
          </Link>

          {/* Nav */}
          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/dashboard"
              className="text-sm px-3 py-1.5 rounded-md hover:bg-muted transition-colors"
            >
              Boards
            </Link>
            <Link
              to="/calendar"
              className="text-sm px-3 py-1.5 rounded-md hover:bg-muted transition-colors"
            >
              Calendrier
            </Link>
          </nav>

          {/* User */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {user && (
              <span className="text-sm text-muted-foreground hidden sm:block">
                {user.name}
              </span>
            )}
            {user?.isAdmin && (
              <Link
                to="/admin"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Admin
              </Link>
            )}
            <button
              onClick={handleSignOut}
              className="text-sm px-3 py-1.5 rounded-md border border-border hover:bg-muted transition-colors"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden flex flex-col">
        <Outlet />
      </main>
    </div>
  )
}
