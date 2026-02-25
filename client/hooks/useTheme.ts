/**
 * Gestion du thème global (Light / Dark / Système).
 * Persiste le choix dans localStorage via zustand/persist.
 * Applique / retire la classe `.dark` sur <html>.
 */
import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'light' | 'dark' | 'system'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
    }),
    { name: 'taskflow-theme' },
  ),
)

/**
 * Hook à appeler une seule fois (dans App ou un ThemeProvider).
 * Applique la classe dark sur <html> et écoute les changements OS.
 */
export function useTheme() {
  const { theme, setTheme } = useThemeStore()

  useEffect(() => {
    const root = document.documentElement

    function applyDark(dark: boolean) {
      root.classList.toggle('dark', dark)
    }

    if (theme === 'dark') {
      applyDark(true)
      return
    }
    if (theme === 'light') {
      applyDark(false)
      return
    }

    // System
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    applyDark(mq.matches)
    const handler = (e: MediaQueryListEvent) => applyDark(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme])

  return { theme, setTheme }
}
