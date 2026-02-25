import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import api from '@/lib/api'
import { useBoardStore } from '@/stores/boardStore'
import { boardKeys } from '@/hooks/useBoards'
import type { ColumnDTO } from '@/types/api'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CreateColumnPayload {
  boardId: string
  title: string
}

export interface UpdateColumnPayload {
  boardId: string
  columnId: string
  title: string
}

export interface DeleteColumnPayload {
  boardId: string
  columnId: string
}

export interface ReorderColumnsPayload {
  boardId: string
  columnOrder: string[]
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

/**
 * Crée une nouvelle colonne à la fin du board.
 * Met à jour le store Zustand de façon optimiste.
 */
export function useCreateColumn() {
  const qc = useQueryClient()
  const addColumn = useBoardStore((s) => s.addColumn)

  return useMutation<ColumnDTO, Error, CreateColumnPayload>({
    mutationFn: async ({ boardId, title }) => {
      const { data } = await api.post<ColumnDTO>(`/api/boards/${boardId}/columns`, { title })
      return data
    },
    onSuccess: (column) => {
      addColumn(column)
      qc.invalidateQueries({ queryKey: boardKeys.detail(column.boardId) })
    },
    onError: () => {
      toast.error('Impossible de créer la colonne')
    },
  })
}

/**
 * Renomme une colonne.
 */
export function useUpdateColumn() {
  const updateColumn = useBoardStore((s) => s.updateColumn)

  return useMutation<ColumnDTO, Error, UpdateColumnPayload>({
    mutationFn: async ({ boardId, columnId, title }) => {
      const { data } = await api.patch<ColumnDTO>(
        `/api/boards/${boardId}/columns/${columnId}`,
        { title }
      )
      return data
    },
    onSuccess: (column) => {
      // Mise à jour optimiste dans le store
      updateColumn(column.id, { title: column.title })
    },
    onError: () => {
      toast.error('Impossible de renommer la colonne')
    },
  })
}

/**
 * Supprime une colonne et toutes ses cartes.
 */
export function useDeleteColumn() {
  const qc = useQueryClient()
  const deleteColumn = useBoardStore((s) => s.deleteColumn)

  return useMutation<void, Error, DeleteColumnPayload>({
    mutationFn: async ({ boardId, columnId }) => {
      await api.delete(`/api/boards/${boardId}/columns/${columnId}`)
    },
    onSuccess: (_, { boardId, columnId }) => {
      deleteColumn(columnId)
      qc.invalidateQueries({ queryKey: boardKeys.detail(boardId) })
    },
    onError: () => {
      toast.error('Impossible de supprimer la colonne')
    },
  })
}

/**
 * Réordonne les colonnes du board.
 * Mise à jour optimiste dans le store avant la requête API.
 */
export function useReorderColumns() {
  const qc = useQueryClient()
  const reorderColumns = useBoardStore((s) => s.reorderColumns)

  return useMutation<void, Error, ReorderColumnsPayload, { previousOrder: string[] }>({
    mutationFn: async ({ boardId, columnOrder }) => {
      await api.patch(`/api/boards/${boardId}/columns/reorder`, { columnOrder })
    },
    onMutate: async ({ columnOrder }) => {
      // Snapshot de l'ordre précédent pour rollback
      const board = useBoardStore.getState().board
      const previousOrder = board?.columnOrder ?? []

      // Mise à jour optimiste
      reorderColumns(columnOrder)

      return { previousOrder }
    },
    onError: (_err, _vars, context) => {
      // Rollback
      if (context?.previousOrder) {
        reorderColumns(context.previousOrder)
      }
      toast.error('Impossible de réordonner les colonnes')
    },
    onSuccess: (_, { boardId }) => {
      qc.invalidateQueries({ queryKey: boardKeys.detail(boardId) })
    },
  })
}
