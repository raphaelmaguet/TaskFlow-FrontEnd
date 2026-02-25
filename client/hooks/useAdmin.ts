/**
 * Hooks react-query pour le back-office admin.
 * Toutes les routes sont protégées côté backend par isAdmin middleware.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import api from '@/lib/api'
import type { UserDTO, SubscriptionTier } from '@/types/api'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AdminUserListResponse {
  users: UserDTO[]
  total: number
  page: number
  limit: number
  pages: number
}

export interface AdminListParams {
  q?: string
  page?: number
  limit?: number
}

export interface UpdateUserPayload {
  isActive?: boolean
  isAdmin?: boolean
  subscriptionTier?: SubscriptionTier
}

// ── Query Keys ────────────────────────────────────────────────────────────────

export const adminKeys = {
  all: ['admin'] as const,
  users: (params: AdminListParams) => [...adminKeys.all, 'users', params] as const,
}

// ── useAdminUsers ─────────────────────────────────────────────────────────────

export function useAdminUsers(params: AdminListParams = {}) {
  const { q = '', page = 1, limit = 20 } = params
  return useQuery<AdminUserListResponse>({
    queryKey: adminKeys.users({ q, page, limit }),
    queryFn: async () => {
      const { data } = await api.get<AdminUserListResponse>('/api/admin/users', {
        params: { q: q || undefined, page, limit },
      })
      return data
    },
    staleTime: 30 * 1000,
    placeholderData: (prev) => prev, // garde les données précédentes lors du changement de page
  })
}

// ── useUpdateAdminUser ────────────────────────────────────────────────────────

export function useUpdateAdminUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateUserPayload & { id: string }) => {
      const { data } = await api.patch<UserDTO>(`/api/admin/users/${id}`, payload)
      return data
    },
    onSuccess: () => {
      // Invalider toutes les listes admin pour forcer un rechargement
      queryClient.invalidateQueries({ queryKey: adminKeys.all })
      toast.success('Utilisateur mis à jour')
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      const msg = err?.response?.data?.error ?? 'Erreur lors de la mise à jour'
      toast.error(msg)
    },
  })
}
