import { useEffect } from 'react'
import type { Socket } from 'socket.io-client'
import { connectSocket, disconnectSocket } from '@/lib/socket'
import { getAccessToken } from '@/lib/api'
import { useBoardStore } from '@/stores/boardStore'
import { useUIStore } from '@/stores/uiStore'
import { useAuth } from '@/lib/authContext'
import type {
  WsCardPayload,
  WsCardDeletedPayload,
  WsCardMovedPayload,
  WsColumnPayload,
  WsColumnDeletedPayload,
  WsColumnsReorderedPayload,
} from '@/types/api'

/**
 * Gère la connexion socket.io pour un board donné.
 * - Connecte le socket avec le JWT Appwrite (récupéré/caché via getAccessToken)
 * - Rejoint la room `board:{boardId}`
 * - Écoute les événements WS et met à jour le store Zustand
 * - Met à jour wsStatus dans uiStore
 * - Quitte la room et déconnecte au démontage
 */
export function useBoardSocket(boardId: string | undefined): void {
  const { authenticated } = useAuth()
  const setWsStatus = useUIStore((s) => s.setWsStatus)

  useEffect(() => {
    if (!boardId || !authenticated) return

    let cancelled = false
    let socket: Socket | undefined

    // ── Statut de connexion ──────────────────────────────────────────────────
    // board:join est émis dans onConnect : le middleware auth serveur a validé le
    // JWT avant que la room soit rejointe — évite les emits silencieusement ignorés.
    const onConnect = () => {
      setWsStatus('connected')
      socket?.emit('board:join', boardId)
    }
    const onDisconnect = () => setWsStatus('disconnected')
    const onReconnecting = () => setWsStatus('reconnecting')
    const onConnectError = (err: Error) => {
      console.warn('[socket] connect_error:', err.message)
      setWsStatus('disconnected')
    }

    // ── Événements cartes ────────────────────────────────────────────────────
    const onCardCreated = ({ card }: WsCardPayload) => {
      useBoardStore.getState().addCard(card)
    }

    const onCardUpdated = ({ card }: WsCardPayload) => {
      useBoardStore.getState().updateCard(card.id, card)
    }

    const onCardDeleted = ({ cardId, columnId }: WsCardDeletedPayload) => {
      useBoardStore.getState().deleteCard(cardId, columnId)
    }

    const onCardMoved = ({ cardId, fromColumnId, toColumnId, newIndex }: WsCardMovedPayload) => {
      useBoardStore.getState().moveCard({ cardId, fromColumnId, toColumnId, newIndex })
    }

    // ── Événements colonnes ──────────────────────────────────────────────────
    const onColumnCreated = ({ column }: WsColumnPayload) => {
      useBoardStore.getState().addColumn(column)
    }

    const onColumnUpdated = ({ column }: WsColumnPayload) => {
      useBoardStore.getState().updateColumn(column.id, { title: column.title })
    }

    const onColumnDeleted = ({ columnId }: WsColumnDeletedPayload) => {
      useBoardStore.getState().deleteColumn(columnId)
    }

    const onColumnsReordered = ({ columnOrder }: WsColumnsReorderedPayload) => {
      useBoardStore.getState().reorderColumns(columnOrder)
    }

    // ── Connexion asynchrone (JWT Appwrite caché) ─────────────────────────────
    void (async () => {
      const token = await getAccessToken()
      if (cancelled || !token) return

      socket = connectSocket(token)

      socket.on('connect', onConnect)
      socket.on('disconnect', onDisconnect)
      socket.on('connect_error', onConnectError)
      socket.io.on('reconnect_attempt', onReconnecting)

      // Socket déjà connecté (navigation entre boards) : rejoindre immédiatement
      if (socket.connected) {
        setWsStatus('connected')
        socket.emit('board:join', boardId)
      }

      socket.on('card:created', onCardCreated)
      socket.on('card:updated', onCardUpdated)
      socket.on('card:deleted', onCardDeleted)
      socket.on('card:moved', onCardMoved)
      socket.on('column:created', onColumnCreated)
      socket.on('column:updated', onColumnUpdated)
      socket.on('column:deleted', onColumnDeleted)
      socket.on('columns:reordered', onColumnsReordered)
    })()

    return () => {
      cancelled = true

      if (socket) {
        // Quitter la room avant de nettoyer
        socket.emit('board:leave', boardId)

        // Retirer les handlers
        socket.off('connect', onConnect)
        socket.off('disconnect', onDisconnect)
        socket.off('connect_error', onConnectError)
        socket.io.off('reconnect_attempt', onReconnecting)
        socket.off('card:created', onCardCreated)
        socket.off('card:updated', onCardUpdated)
        socket.off('card:deleted', onCardDeleted)
        socket.off('card:moved', onCardMoved)
        socket.off('column:created', onColumnCreated)
        socket.off('column:updated', onColumnUpdated)
        socket.off('column:deleted', onColumnDeleted)
        socket.off('columns:reordered', onColumnsReordered)
      }

      // Déconnecter le socket et repasser en idle (quitter la page board ≠ perte de connexion)
      disconnectSocket()
      setWsStatus('idle')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId, authenticated])
}
