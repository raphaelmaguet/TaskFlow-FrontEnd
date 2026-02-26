import { useState, useEffect } from 'react'

const MOBILE_MAX_WIDTH = 640 // correspond au breakpoint `sm` de Tailwind

/**
 * Retourne `true` si l'écran est un smartphone (< 640px).
 * Se met à jour dynamiquement lors du resize.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < MOBILE_MAX_WIDTH : false
  )

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH - 1}px)`)

    function onChange(e: MediaQueryListEvent | MediaQueryList) {
      setIsMobile(e.matches)
    }

    // État initial
    onChange(mql)

    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return isMobile
}
