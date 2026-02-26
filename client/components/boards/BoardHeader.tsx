import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/authContext'
import type { BoardDTO } from '@/types/api'
import {
  useBoardMembers,
  useUpdateBoard,
  useDeleteBoard,
  useRemoveMember,
  useCreateInvitation,
} from '@/hooks/useBoards'
import BoardSettingsPanel from './BoardSettingsPanel'

// ── Schemas ───────────────────────────────────────────────────────────────────

const TitleSchema = z.object({ title: z.string().min(1).max(100) })
type TitleForm = z.infer<typeof TitleSchema>

const InviteSchema = z.object({ email: z.string().email() })
type InviteForm = z.infer<typeof InviteSchema>

// ── Component ─────────────────────────────────────────────────────────────────

interface BoardHeaderProps {
  board: BoardDTO
}

export default function BoardHeader({ board }: BoardHeaderProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isOwner = user?.supabaseId === board.ownerId

  const [editingTitle, setEditingTitle] = useState(false)
  const [showMembers, setShowMembers] = useState(false)
  const [showInvite, setShowInvite] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  const updateBoard = useUpdateBoard(board.id)
  const deleteBoard = useDeleteBoard()
  const removeMember = useRemoveMember(board.id)
  const createInvitation = useCreateInvitation(board.id)
  const { data: members = [], isLoading: membersLoading } = useBoardMembers(
    showMembers || showInvite ? board.id : undefined
  )

  const titleRef = useRef<HTMLInputElement>(null)

  const titleForm = useForm<TitleForm>({
    resolver: zodResolver(TitleSchema),
    defaultValues: { title: board.title },
  })

  const inviteForm = useForm<InviteForm>({
    resolver: zodResolver(InviteSchema),
    defaultValues: { email: '' },
  })

  useEffect(() => {
    if (editingTitle) titleRef.current?.select()
  }, [editingTitle])

  async function onSaveTitle(data: TitleForm) {
    if (data.title === board.title) {
      setEditingTitle(false)
      return
    }
    await updateBoard.mutateAsync({ title: data.title })
    setEditingTitle(false)
  }

  async function handleArchive() {
    if (!confirm(t('board.archiveConfirm', { title: board.title }))) return
    await deleteBoard.mutateAsync(board.id)
    navigate('/dashboard')
  }

  async function handleInvite(data: InviteForm) {
    await createInvitation.mutateAsync(data.email)
    inviteForm.reset()
    setShowInvite(false)
  }

  function getBgStyle(): React.CSSProperties {
    const { type, value } = board.background
    if (type === 'gradient') return { background: value }
    if (type === 'image')
      return {
        backgroundImage: `url(${value})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    return { backgroundColor: value }
  }

  return (
    <header
      className="relative flex flex-wrap items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 border-b border-white/20"
      style={getBgStyle()}
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/30 pointer-events-none" />

      {/* Titre éditable */}
      <div className="relative z-10 flex-1 min-w-0">
        {editingTitle && isOwner ? (
          <form onSubmit={titleForm.handleSubmit(onSaveTitle)} className="flex items-center gap-2">
            <input
              ref={titleRef}
              {...titleForm.register('title')}
              className="font-bold text-lg text-white bg-black/30 border border-white/30 rounded px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-white/50 w-64"
              onBlur={titleForm.handleSubmit(onSaveTitle)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  titleForm.reset({ title: board.title })
                  setEditingTitle(false)
                }
              }}
            />
          </form>
        ) : (
          <h1
            className={cn(
              'font-bold text-lg text-white truncate',
              isOwner && 'cursor-pointer hover:bg-black/20 rounded px-2 py-0.5 -mx-2 transition-colors'
            )}
            onClick={() => isOwner && setEditingTitle(true)}
            title={isOwner ? t('board.editTitle') : undefined}
          >
            {board.title}
          </h1>
        )}
      </div>

      {/* Actions */}
      <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 flex-wrap">
        {/* Bouton Membres */}
        <button
          onClick={() => {
            setShowInvite(false)
            setShowMembers((v) => !v)
          }}
          className="flex items-center gap-1.5 text-xs sm:text-sm text-white/90 hover:text-white bg-black/25 hover:bg-black/40 rounded-md px-2 sm:px-3 py-1.5 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
            />
          </svg>
          <span className="hidden sm:inline">{board.members.length}</span>
        </button>

        {/* Bouton Inviter */}
        <button
          onClick={() => {
            setShowMembers(false)
            setShowInvite((v) => !v)
          }}
          className="text-xs sm:text-sm text-white/90 hover:text-white bg-black/25 hover:bg-black/40 rounded-md px-2 sm:px-3 py-1.5 transition-colors"
        >
          {t('board.invite')}
        </button>

        {/* Bouton Archiver (owner seulement) */}
        {isOwner && (
          <button
            onClick={handleArchive}
            disabled={deleteBoard.isPending}
            className="text-xs sm:text-sm text-white/90 hover:text-white bg-black/25 hover:bg-black/40 rounded-md px-2 sm:px-3 py-1.5 transition-colors disabled:opacity-50"
          >
            {t('board.archive')}
          </button>
        )}

        {/* Bouton Paramètres (owner seulement) */}
        {isOwner && (
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-1.5 text-xs sm:text-sm text-white/90 hover:text-white bg-black/25 hover:bg-black/40 rounded-md px-2 sm:px-3 py-1.5 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="hidden sm:inline">{t('board.settings')}</span>
          </button>
        )}
      </div>

      {/* Panel Membres */}
      {showMembers && (
        <div className="absolute top-full right-4 mt-1 z-50 w-72 bg-card rounded-lg shadow-xl border border-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">{t('board.members')}</h3>
            <button
              onClick={() => setShowMembers(false)}
              className="text-muted-foreground hover:text-foreground transition-colors text-lg leading-none"
            >
              ×
            </button>
          </div>
          {membersLoading ? (
            <p className="text-sm text-muted-foreground">{t('board.membersLoading')}</p>
          ) : (
            <ul className="space-y-2">
              {members.map((m) => (
                <li key={m.userId} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary shrink-0">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{m.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        'text-xs px-1.5 py-0.5 rounded',
                        m.role === 'owner'
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {m.role === 'owner' ? t('board.ownerRole') : t('board.memberRole')}
                    </span>
                    {isOwner && m.role !== 'owner' && (
                      <button
                        onClick={() => removeMember.mutate(m.userId)}
                        disabled={removeMember.isPending}
                        className="text-xs text-destructive hover:text-destructive/80 transition-colors"
                        title={t('board.removeMember')}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Panel Inviter */}
      {showInvite && (
        <div className="absolute top-full right-4 mt-1 z-50 w-72 bg-card rounded-lg shadow-xl border border-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">{t('board.inviteByEmail')}</h3>
            <button
              onClick={() => setShowInvite(false)}
              className="text-muted-foreground hover:text-foreground transition-colors text-lg leading-none"
            >
              ×
            </button>
          </div>
          <form onSubmit={inviteForm.handleSubmit(handleInvite)} className="space-y-3">
            <div className="space-y-1">
              <input
                type="email"
                placeholder="adresse@email.com"
                autoComplete="off"
                {...inviteForm.register('email')}
                className={cn(
                  'w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring',
                  inviteForm.formState.errors.email &&
                    'border-destructive focus:ring-destructive'
                )}
              />
              {inviteForm.formState.errors.email && (
                <p className="text-xs text-destructive">
                  {inviteForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={createInvitation.isPending}
              className="w-full px-3 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {createInvitation.isPending ? t('board.inviteSending') : t('board.inviteSend')}
            </button>
          </form>
        </div>
      )}

      {/* Panel Paramètres (owner seulement) */}
      {showSettings && (
        <BoardSettingsPanel board={board} onClose={() => setShowSettings(false)} />
      )}
    </header>
  )
}
