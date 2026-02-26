import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Bell, CheckCheck, X, User, ClipboardList } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, useDeleteNotification } from '@/hooks/useNotifications'
import { useQueryClient } from '@tanstack/react-query'
import { getSocket } from '@/lib/socket'
import type { NotificationDTO } from '@/types/api'

function timeAgo(iso: string, t: (key: string, opts?: Record<string, unknown>) => string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return t('notifications.timeJustNow')
  if (minutes < 60) return t('notifications.timeMinutes', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('notifications.timeHours', { count: hours })
  const days = Math.floor(hours / 24)
  return t('notifications.timeDays', { count: days })
}

interface NotificationInboxProps {
  open: boolean
  onClose: () => void
}

export default function NotificationInbox({ open, onClose }: NotificationInboxProps) {
  const { t } = useTranslation()
  const { data: notifications = [], refetch } = useNotifications()
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()
  const deleteNotif = useDeleteNotification()
  const navigate = useNavigate()
  const qc = useQueryClient()

  // Écoute des notifications temps réel via WebSocket
  useEffect(() => {
    const socket = getSocket()
    if (!socket.connected) return

    function onNewNotif(notif: NotificationDTO) {
      qc.setQueryData<NotificationDTO[]>(['notifications'], (old) =>
        old ? [notif, ...old] : [notif]
      )
    }

    socket.on('notification:new', onNewNotif)
    return () => { socket.off('notification:new', onNewNotif) }
  }, [qc])

  // Refetch quand on ouvre le panneau
  useEffect(() => {
    if (open) refetch()
  }, [open, refetch])

  const unreadCount = notifications.filter((n) => !n.isRead).length

  function handleClick(notif: NotificationDTO) {
    if (!notif.isRead) markRead.mutate(notif.id)
    navigate(`/board/${notif.boardId}?card=${notif.cardId}`)
    onClose()
  }

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px]"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <div
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-80 bg-card border-r border-border shadow-2xl flex flex-col transition-transform duration-300 ease-in-out',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-sm">{t('notifications.title')}</h2>
            {unreadCount > 0 && (
              <span className="text-xs bg-primary text-primary-foreground rounded-full px-1.5 py-0.5 font-bold leading-none">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-muted"
                title={t('notifications.markAllRead')}
              >
                <CheckCheck className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2 px-6">
              <Bell className="h-8 w-8 opacity-30" />
              <p className="text-sm text-center">{t('notifications.empty')}</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {notifications.map((notif) => (
                <li key={notif.id} className="group/notif relative">
                  <button
                    onClick={() => handleClick(notif)}
                    className={cn(
                      'w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors flex items-start gap-3',
                      !notif.isRead && 'bg-primary/5'
                    )}
                  >
                    {/* Icon */}
                    <div className={cn(
                      'shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5',
                      notif.type === 'card_assigned'
                        ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400'
                    )}>
                      {notif.type === 'card_assigned'
                        ? <User className="h-4 w-4" />
                        : <ClipboardList className="h-4 w-4" />
                      }
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm leading-snug">
                        <span className="font-medium">{notif.senderName}</span>
                        {notif.type === 'card_assigned'
                          ? ` ${t('notifications.cardAssigned', { sender: '' })} `
                          : ` ${t('notifications.checklistAssigned', { sender: '' })} `
                        }
                        <span className="font-medium">« {notif.cardTitle} »</span>
                      </p>
                      {notif.type === 'checklist_item_assigned' && notif.checklistItemText && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          → {notif.checklistItemText}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {notif.boardTitle} · {timeAgo(notif.createdAt, t)}
                      </p>
                    </div>

                    {/* Unread dot */}
                    {!notif.isRead && (
                      <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" />
                    )}
                  </button>

                  {/* Delete button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteNotif.mutate(notif.id)
                    }}
                    className="absolute top-2 right-2 p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all opacity-0 group-hover/notif:opacity-100"
                    title={t('notifications.deleteNotif')}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}

/**
 * Badge cloche pour le header — affiche le nombre de notifications non lues.
 */
export function NotificationBellButton({ unreadCount, onClick }: { unreadCount: number; onClick: () => void }) {
  const { t } = useTranslation()
  return (
    <button
      onClick={onClick}
      className="relative p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
      title={t('notifications.title')}
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[18px] h-[18px] text-[10px] font-bold bg-destructive text-destructive-foreground rounded-full px-1 leading-none">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  )
}
