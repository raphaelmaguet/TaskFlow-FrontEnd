import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import api from '@/lib/api'
import type { BoardDTO, BoardWithColumnsDTO, InvitationDTO } from '@/types/api'

// ── Query Keys ────────────────────────────────────────────────────────────────

export const boardKeys = {
  all: ['boards'] as const,
  list: () => [...boardKeys.all, 'list'] as const,
  archived: () => [...boardKeys.all, 'archived'] as const,
  detail: (id: string) => [...boardKeys.all, 'detail', id] as const,
  members: (id: string) => [...boardKeys.all, 'members', id] as const,
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface BoardMemberInfo {
  userId: string
  role: 'owner' | 'member'
  name: string
  email: string
  avatarUrl?: string
}

export interface CreateBoardPayload {
  title: string
  background?: { type: 'color' | 'gradient' | 'image'; value: string }
}

export interface UpdateBoardPayload {
  title?: string
  background?: { type: 'color' | 'gradient' | 'image'; value: string }
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

/**
 * Liste tous les boards de l'utilisateur.
 */
export function useBoards() {
  return useQuery<BoardDTO[]>({
    queryKey: boardKeys.list(),
    queryFn: async () => {
      const { data } = await api.get<BoardDTO[]>('/api/boards')
      return data
    },
  })
}

/**
 * Récupère un board complet avec ses colonnes et ses cartes.
 */
export function useBoard(id: string | undefined) {
  return useQuery<BoardWithColumnsDTO>({
    queryKey: boardKeys.detail(id!),
    queryFn: async () => {
      const { data } = await api.get<BoardWithColumnsDTO>(`/api/boards/${id}`)
      return data
    },
    enabled: !!id,
  })
}

/**
 * Liste les membres d'un board avec leurs infos.
 */
export function useBoardMembers(boardId: string | undefined) {
  return useQuery<BoardMemberInfo[]>({
    queryKey: boardKeys.members(boardId!),
    queryFn: async () => {
      const { data } = await api.get<BoardMemberInfo[]>(`/api/boards/${boardId}/members`)
      return data
    },
    enabled: !!boardId,
  })
}

/**
 * Crée un nouveau board.
 */
export function useCreateBoard() {
  const qc = useQueryClient()

  return useMutation<BoardDTO, Error, CreateBoardPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<BoardDTO>('/api/boards', payload)
      return data
    },
    onSuccess: (board) => {
      // Ajout optimiste dans le cache pour affichage immédiat
      qc.setQueryData<BoardDTO[]>(boardKeys.list(), (old) =>
        old ? [...old, board] : [board],
      )
      qc.invalidateQueries({ queryKey: boardKeys.list() })
      toast.success(`Board « ${board.title} » créé`)
    },
    onError: () => {
      toast.error('Impossible de créer le board')
    },
  })
}

/**
 * Met à jour le titre ou le background d'un board.
 */
export function useUpdateBoard(boardId: string) {
  const qc = useQueryClient()

  return useMutation<BoardDTO, Error, UpdateBoardPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.patch<BoardDTO>(`/api/boards/${boardId}`, payload)
      return data
    },
    onSuccess: (board) => {
      qc.setQueryData(boardKeys.detail(boardId), (old: BoardWithColumnsDTO | undefined) =>
        old ? { ...old, ...board } : old
      )
      qc.invalidateQueries({ queryKey: boardKeys.list() })
    },
    onError: () => {
      toast.error('Impossible de modifier le board')
    },
  })
}

/**
 * Archive (soft delete) un board.
 */
export function useDeleteBoard() {
  const qc = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: async (boardId) => {
      await api.delete(`/api/boards/${boardId}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: boardKeys.list() })
      qc.invalidateQueries({ queryKey: boardKeys.archived() })
      toast.success('Board archivé')
    },
    onError: () => {
      toast.error("Impossible d'archiver le board")
    },
  })
}

/**
 * Liste les boards archivés de l'utilisateur.
 */
export function useArchivedBoards() {
  return useQuery<BoardDTO[]>({
    queryKey: boardKeys.archived(),
    queryFn: async () => {
      const { data } = await api.get<BoardDTO[]>('/api/boards/archived')
      return data
    },
  })
}

/**
 * Désarchive un board.
 */
export function useUnarchiveBoard() {
  const qc = useQueryClient()

  return useMutation<BoardDTO, Error, string>({
    mutationFn: async (boardId) => {
      const { data } = await api.patch<BoardDTO>(`/api/boards/${boardId}/unarchive`)
      return data
    },
    onSuccess: (board) => {
      qc.invalidateQueries({ queryKey: boardKeys.list() })
      qc.invalidateQueries({ queryKey: boardKeys.archived() })
      toast.success(`Board « ${board.title} » restauré`)
    },
    onError: () => {
      toast.error('Impossible de désarchiver le board')
    },
  })
}

/**
 * Retire un membre d'un board.
 */
export function useRemoveMember(boardId: string) {
  const qc = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: async (userId) => {
      await api.delete(`/api/boards/${boardId}/members/${userId}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: boardKeys.members(boardId) })
      toast.success('Membre retiré')
    },
    onError: () => {
      toast.error('Impossible de retirer ce membre')
    },
  })
}

/**
 * Envoie une invitation par email.
 */
export function useCreateInvitation(boardId: string) {
  return useMutation<InvitationDTO, Error, string>({
    mutationFn: async (email) => {
      const { data } = await api.post<InvitationDTO>(`/api/boards/${boardId}/invitations`, {
        email,
      })
      return data
    },
    onSuccess: (inv) => {
      toast.success(`Invitation envoyée à ${inv.email}`)
    },
    onError: (err: any) => {
      const code: string = err?.response?.data?.code ?? ''
      if (code === 'ALREADY_MEMBER') {
        toast.error('Cet utilisateur est déjà membre du board')
      } else {
        toast.error("Impossible d'envoyer l'invitation")
      }
    },
  })
}
