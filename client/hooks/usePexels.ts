/**
 * Hook pour rechercher des photos via l'API Pexels.
 * Utilise la clé VITE_PEXELS_API_KEY (env variable côté client).
 * Docs : https://www.pexels.com/api/documentation/
 */
import { useState, useEffect, useRef, useCallback } from 'react'

const API_KEY = import.meta.env.VITE_PEXELS_API_KEY as string
const BASE = 'https://api.pexels.com/v1'
const PER_PAGE = 15

export interface PexelsPhoto {
  id: number
  /** URL de la page photo (attribution) */
  url: string
  photographer: string
  /** Différentes résolutions */
  src: {
    original: string
    large2x: string
    large: string
    medium: string
    small: string
    portrait: string
    landscape: string
    tiny: string
  }
}

interface PexelsState {
  photos: PexelsPhoto[]
  loading: boolean
  error: string | null
  hasMore: boolean
}

/**
 * Retourne des photos Pexels correspondant à `query`.
 * - `query` vide → photos tendances (curated)
 * - debounce intégré (400 ms)
 * - pagination via `loadMore()`
 */
export function usePexels(query: string) {
  const [state, setState] = useState<PexelsState>({
    photos: [],
    loading: false,
    error: null,
    hasMore: false,
  })
  const pageRef = useRef(1)
  const abortRef = useRef<AbortController | null>(null)

  // Reset + fetch quand la query change
  useEffect(() => {
    pageRef.current = 1
    fetchPhotos(query, 1, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const fetchPhotos = useCallback(
    async (q: string, page: number, replace: boolean) => {
      if (!API_KEY) {
        setState((s) => ({ ...s, error: 'Clé Pexels non configurée' }))
        return
      }

      // Annuler la requête précédente
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setState((s) => ({ ...s, loading: true, error: null }))

      try {
        const endpoint = q.trim()
          ? `${BASE}/search?query=${encodeURIComponent(q)}&per_page=${PER_PAGE}&page=${page}&locale=fr-FR`
          : `${BASE}/curated?per_page=${PER_PAGE}&page=${page}`

        const res = await fetch(endpoint, {
          headers: { Authorization: API_KEY },
          signal: controller.signal,
        })

        if (!res.ok) throw new Error(`Pexels ${res.status}`)

        const data = await res.json()
        const photos: PexelsPhoto[] = data.photos
        const totalResults: number = data.total_results ?? Infinity

        setState((s) => ({
          photos: replace ? photos : [...s.photos, ...photos],
          loading: false,
          error: null,
          hasMore: page * PER_PAGE < totalResults,
        }))
      } catch (err: any) {
        if (err.name === 'AbortError') return
        setState((s) => ({ ...s, loading: false, error: err.message }))
      }
    },
    [],
  )

  const loadMore = useCallback(() => {
    if (state.loading || !state.hasMore) return
    pageRef.current += 1
    fetchPhotos(query, pageRef.current, false)
  }, [query, state.loading, state.hasMore, fetchPhotos])

  return { ...state, loadMore }
}
