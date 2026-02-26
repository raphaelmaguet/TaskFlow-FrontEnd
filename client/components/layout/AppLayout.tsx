import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Sun, Moon, Monitor, Menu, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/lib/authContext'
import { useUIStore } from '@/stores/uiStore'
import { useThemeStore, type Theme } from '@/hooks/useTheme'
import { useNotifications } from '@/hooks/useNotifications'
import NotificationInbox, { NotificationBellButton } from '@/components/layout/NotificationInbox'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { cn } from '@/lib/utils'
import logoImg from '@/assets/Logo.png'

const THEME_OPTIONS: { value: Theme; icon: React.ElementType; labelKey: string }[] = [
  { value: 'light', icon: Sun, labelKey: 'layout.theme.light' },
  { value: 'system', icon: Monitor, labelKey: 'layout.theme.system' },
  { value: 'dark', icon: Moon, labelKey: 'layout.theme.dark' },
]

function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, setTheme } = useThemeStore()
  return (
    <div className="flex items-center bg-muted rounded-lg p-0.5 gap-0.5">
      {THEME_OPTIONS.map(({ value, icon: Icon, labelKey }) => {
        const label = t(labelKey)
        return (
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
        )
      })}
    </div>
  )
}

/**
 * Layout principal des pages authentifiées.
 * Header simplifié — sidebar et nav complète ajoutées en ÉPIC-03.
 */
export default function AppLayout() {
  const { t } = useTranslation()
  const { user, signOut } = useAuth()
  const wsStatus = useUIStore((s) => s.wsStatus)
  const { data: notifications = [] } = useNotifications()
  const [inboxOpen, setInboxOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const unreadCount = notifications.filter((n) => !n.isRead).length

  async function handleSignOut() {
    setMobileMenuOpen(false)
    await signOut()
  }

  const userInitials = user?.name
    ? user.name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  return (
    <div className="min-h-screen bg-background flex flex-col h-screen">
      {/* Notification Inbox (panneau latéral gauche) */}
      <NotificationInbox open={inboxOpen} onClose={() => setInboxOpen(false)} />

      {/* Bandeau WebSocket déconnecté (FR39) */}
      {wsStatus === 'reconnecting' && (
        <div className="bg-yellow-500 text-white text-center text-xs sm:text-sm py-1.5 px-4 z-50">
          Reconnexion en cours…
        </div>
      )}
      {wsStatus === 'disconnected' && user && (
        <div className="bg-destructive text-destructive-foreground text-center text-xs sm:text-sm py-1.5 px-4 z-50">
          {t('layout.disconnected')}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="flex items-center justify-between h-14 px-3 sm:px-4 max-w-screen-2xl mx-auto">
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-2 shrink-0">
            <img src={logoImg} alt="Laneo" className="h-7 sm:h-8 w-auto rounded-lg" />
            <span className="font-bold text-base sm:text-lg text-primary">Laneo</span>
          </Link>

          {/* Nav desktop */}
          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/dashboard"
              className="text-sm px-3 py-1.5 rounded-md hover:bg-muted transition-colors"
            >
              {t('layout.boards')}
            </Link>
            <Link
              to="/calendar"
              className="text-sm px-3 py-1.5 rounded-md hover:bg-muted transition-colors"
            >
              {t('layout.calendar')}
            </Link>
          </nav>

          {/* Actions desktop */}
          <div className="hidden md:flex items-center gap-2">
            <LanguageSwitcher variant="dropdown" />
            <ThemeToggle />
            <NotificationBellButton unreadCount={unreadCount} onClick={() => setInboxOpen(true)} />

            {user?.isAdmin && (
              <Link
                to="/admin"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                {t('layout.admin')}
              </Link>
            )}

            {user && (
              <Link
                to="/profile"
                className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-muted transition-colors"
                title="Mon profil"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-7 h-7 rounded-full object-cover border border-border"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center text-xs font-bold text-primary border border-border">
                    {userInitials}
                  </div>
                )}
                <span className="text-sm text-muted-foreground hidden lg:block max-w-[100px] truncate">
                  {user.name}
                </span>
              </Link>
            )}

            <button
              onClick={handleSignOut}
              className="text-sm px-3 py-1.5 rounded-md border border-border hover:bg-muted transition-colors"
            >
              {t('layout.logout')}
            </button>
          </div>

          {/* Actions mobile */}
          <div className="flex md:hidden items-center gap-1.5">
            <NotificationBellButton unreadCount={unreadCount} onClick={() => setInboxOpen(true)} />
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="p-2 rounded-md hover:bg-muted transition-colors"
              aria-label={mobileMenuOpen ? t('layout.closeMenu') : t('layout.openMenu')}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Menu mobile déroulant */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-2 animate-in slide-in-from-top-2 duration-150">
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm px-3 py-2.5 rounded-md hover:bg-muted transition-colors"
            >
              {t('layout.boards')}
            </Link>
            <Link
              to="/calendar"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm px-3 py-2.5 rounded-md hover:bg-muted transition-colors"
            >
              {t('layout.calendar')}
            </Link>
            {user?.isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm px-3 py-2.5 rounded-md hover:bg-muted transition-colors"
              >
                {t('layout.administration')}
              </Link>
            )}
            {user && (
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-md hover:bg-muted transition-colors"
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-6 h-6 rounded-full object-cover border border-border" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-primary/15 flex items-center justify-center text-[10px] font-bold text-primary border border-border">
                    {userInitials}
                  </div>
                )}
                <span className="text-sm">{user.name}</span>
              </Link>
            )}
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-sm text-muted-foreground">Thème</span>
              <ThemeToggle />
            </div>
            <div className="border-t border-border pt-2">
              <button
                onClick={handleSignOut}
                className="w-full text-left text-sm px-3 py-2.5 rounded-md text-destructive hover:bg-destructive/10 transition-colors"
              >
                {t('layout.logout')}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 overflow-hidden flex flex-col">
        <Outlet />
      </main>
    </div>
  )
}
