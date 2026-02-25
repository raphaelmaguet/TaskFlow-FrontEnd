import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import api from '@/lib/api'
import { useBoardStore } from '@/stores/boardStore'
import { boardKeys } from '@/hooks/useBoards'
import type { CardDTO, CardLabelDTO, ChecklistItemDTO } from '@/types/api'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CreateCardPayload {
  boardId: string
  columnId: string
  title: string
}

export interface UpdateCardPayload {
  boardId: string
  cardId: string
  title?: string
  description?: string
  startDate?: string | null
  deadline?: string | null
  labels?: CardLabelDTO[]
  assignees?: string[]
  checklist?: ChecklistItemDTO[]
  isDone?: boolean
}

export interface DeleteCardPayload {
  boardId: string
  cardId: string
  columnId: string
}

export interface MoveCardPayload {
  boardId: string
  cardId: string
  fromColumnId: string
  toColumnId: string
  newIndex: number
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

/**
 * Crée une carte dans une colonne.
 */
export function useCreateCard() {
  const qc = useQueryClient()
  const addCard = useBoardStore((s) => s.addCard)

  return useMutation<CardDTO, Error, CreateCardPayload>({
    mutationFn: async ({ boardId, columnId, title }) => {
      const { data } = await api.post<CardDTO>(`/api/boards/${boardId}/cards`, {
        columnId,
        title,
      })
      return data
    },
    onSuccess: (card) => {
      addCard(card)
      qc.invalidateQueries({ queryKey: boardKeys.detail(card.boardId) })
    },
    onError: () => {
      toast.error('Impossible de créer la carte')
    },
  })
}

/**
 * Met à jour les champs éditables d'une carte.
 */
export function useUpdateCard() {
  const qc = useQueryClient()
  const updateCard = useBoardStore((s) => s.updateCard)

  return useMutation<CardDTO, Error, UpdateCardPayload>({
    mutationFn: async ({ boardId, cardId, ...payload }) => {
      const { data } = await api.patch<CardDTO>(
        `/api/boards/${boardId}/cards/${cardId}`,
        payload
      )
      return data
    },
    onSuccess: (card, { boardId }) => {
      updateCard(card.id, card)
      qc.invalidateQueries({ queryKey: boardKeys.detail(boardId) })
    },
    onError: () => {
      toast.error('Impossible de modifier la carte')
    },
  })
}

/**
 * Archive (soft delete) une carte.
 */
export function useDeleteCard() {
  const qc = useQueryClient()
  const deleteCard = useBoardStore((s) => s.deleteCard)

  return useMutation<void, Error, DeleteCardPayload>({
    mutationFn: async ({ boardId, cardId }) => {
      await api.delete(`/api/boards/${boardId}/cards/${cardId}`)
    },
    onSuccess: (_, { boardId, cardId, columnId }) => {
      deleteCard(cardId, columnId)
      qc.invalidateQueries({ queryKey: boardKeys.detail(boardId) })
    },
    onError: () => {
      toast.error('Impossible de supprimer la carte')
    },
  })
}

/**
 * Déplace une carte (même colonne ou inter-colonnes).
 * Mise à jour optimiste dans le store Zustand + rollback en cas d'erreur.
 */
export function useMoveCard() {
  const qc = useQueryClient()
  const moveCard = useBoardStore((s) => s.moveCard)
  const setBoard = useBoardStore((s) => s.setBoard)

  return useMutation<
    CardDTO,
    Error,
    MoveCardPayload,
    { snapshot: ReturnType<typeof useBoardStore.getState> }
  >({
    mutationFn: async ({ boardId, cardId, toColumnId, newIndex }) => {
      const { data } = await api.patch<CardDTO>(
        `/api/boards/${boardId}/cards/${cardId}/move`,
        { toColumnId, newIndex }
      )
      return data
    },
    onMutate: async (payload) => {
      // Annuler les refetch en cours pour éviter qu'ils écrasent la mise à jour optimiste
      await qc.cancelQueries({ queryKey: boardKeys.detail(payload.boardId) })

      // Snapshot pour rollback
      const snapshot = useBoardStore.getState()

      // Mise à jour optimiste dans le store
      moveCard({
        cardId: payload.cardId,
        fromColumnId: payload.fromColumnId,
        toColumnId: payload.toColumnId,
        newIndex: payload.newIndex,
      })

      return { snapshot }
    },
    onSuccess: (_, { boardId }) => {
      // Invalider le cache pour que le prochain accès au board soit à jour
      qc.invalidateQueries({ queryKey: boardKeys.detail(boardId) })
    },
    onError: (_err, _vars, context) => {
      // Rollback : on remet le board en état snapshot
      if (context?.snapshot.board) {
        setBoard(context.snapshot.board)
      }
      toast.error('Impossible de déplacer la carte')
    },
  })
}
