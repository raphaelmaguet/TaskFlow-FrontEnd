import { io, type Socket } from 'socket.io-client'

let socket: Socket | null = null

/**
 * Retourne le singleton socket.io-client.
 * Crée la connexion si elle n'existe pas encore.
 */
export function getSocket(): Socket {
  if (!socket) {
    // Passer undefined (pas '') pour que socket.io-client utilise l'origine courante
    // → le proxy Vite (/socket.io → backend) prend le relais
    socket = io(import.meta.env.VITE_API_URL || undefined, {
      autoConnect: false,
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      // WebSocket en premier — évite les problèmes CORS avec le polling HTTP
      transports: ['websocket', 'polling'],
    })
  }
  return socket
}

/**
 * Connecte le socket avec le token JWT Supabase dans le handshake.
 * Appeler depuis useBoardSocket au montage du BoardPage.
 */
export function connectSocket(accessToken: string): Socket {
  const s = getSocket()
  s.auth = { token: accessToken }
  if (!s.connected) s.connect()
  return s
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect()
    // Réinitialiser pour forcer la recréation avec un token frais à la prochaine connexion
    socket = null
  }
}
