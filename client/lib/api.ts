import axios from 'axios'
import { account } from './appwrite'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '',
})

// ── Cache du JWT Appwrite ──────────────────────────────────────────────────────
// Le JWT Appwrite dure 15 min et sa génération est rate-limitée (~10/h/user).
// On le met en cache ~14 min pour ne PAS appeler createJWT() à chaque requête.
let cachedJwt: { token: string; expiresAt: number } | null = null
const JWT_TTL_MS = 14 * 60 * 1000

export async function getAccessToken(): Promise<string | null> {
  if (cachedJwt && cachedJwt.expiresAt > Date.now()) return cachedJwt.token
  try {
    const { jwt } = await account.createJWT()
    cachedJwt = { token: jwt, expiresAt: Date.now() + JWT_TTL_MS }
    return jwt
  } catch {
    // Pas de session courante → pas de token
    cachedJwt = null
    return null
  }
}

export function clearAccessToken(): void {
  cachedJwt = null
}

// Injecte le JWT Appwrite (caché) en Authorization header sur chaque requête
api.interceptors.request.use(async (config) => {
  const token = await getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Sur 401 : tenter UN refresh du JWT et rejouer ; sinon déconnexion + /login
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true
      clearAccessToken()
      const token = await getAccessToken()
      if (token) {
        original.headers = original.headers ?? {}
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      }
    }
    if (error.response?.status === 401) {
      clearAccessToken()
      try {
        await account.deleteSession('current')
      } catch {
        // session déjà absente / expirée
      }
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
