import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type { NotificationDTO } from '@/types/api'

const notifKeys = {
  all: ['notifications'] as const,
}

/**
 * Récupère les 50 dernières notifications de l'utilisateur connecté.
 */
export function useNotifications() {
  return useQuery<NotificationDTO[]>({
    queryKey: notifKeys.all,
    queryFn: async () => {
      const { data } = await api.get<NotificationDTO[]>('/api/notifications')
      return data
    },
    refetchInterval: 30_000, // Polling toutes les 30 s en complément du WS
  })
}

/**
 * Marque une notification comme lue.
 */
export function useMarkNotificationRead() {
  const qc = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: async (notifId: string) => {
      await api.patch(`/api/notifications/${notifId}/read`)
    },
    onSuccess: (_data, notifId) => {
      qc.setQueryData<NotificationDTO[]>(notifKeys.all, (old) =>
        old?.map((n) => (n.id === notifId ? { ...n, isRead: true } : n))
      )
    },
  })
}

/**
 * Marque toutes les notifications comme lues.
 */
export function useMarkAllNotificationsRead() {
  const qc = useQueryClient()

  return useMutation<void, Error, void>({
    mutationFn: async () => {
      await api.post('/api/notifications/read-all')
    },
    onSuccess: () => {
      qc.setQueryData<NotificationDTO[]>(notifKeys.all, (old) =>
        old?.map((n) => ({ ...n, isRead: true }))
      )
    },
  })
}

/**
 * Supprime une notification.
 */
export function useDeleteNotification() {
  const qc = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: async (notifId: string) => {
      await api.delete(`/api/notifications/${notifId}`)
    },
    onSuccess: (_data, notifId) => {
      qc.setQueryData<NotificationDTO[]>(notifKeys.all, (old) =>
        old?.filter((n) => n.id !== notifId)
      )
    },
  })
}
