/**
 * Panneau de paramètres du board — accessible uniquement au propriétaire.
 * Onglets : Arrière-plan · Membres & permissions
 */
import { useState, useEffect, useCallback, useRef, type DragEvent as ReactDragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import {
  X,
  Search,
  ImageIcon,
  Loader2,
  Crown,
  Eye,
  PenLine,
  Trash2,
  ChevronDown,
  Settings,
} from 'lucide-react'
import { usePexels } from '@/hooks/usePexels'
import {
  useUpdateBoard,
  useBoardMembers,
  useRemoveMember,
  type BoardMemberInfo,
} from '@/hooks/useBoards'
import type { BoardDTO } from '@/types/api'

// ── Background presets (same as CreateBoardModal) ─────────────────────────────

const GRADIENT_PRESETS: { type: 'gradient'; value: string; label: string }[] = [
  { type: 'gradient', value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', label: 'Cosmos' },
  { type: 'gradient', value: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', label: 'Aurora' },
  { type: 'gradient', value: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', label: 'Océan' },
  { type: 'gradient', value: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', label: 'Forêt' },
]

const COLOR_PRESETS: { type: 'color'; value: string; label: string }[] = [
  { type: 'color', value: '#0079bf', label: 'Bleu' },
  { type: 'color', value: '#d29034', label: 'Orange' },
  { type: 'color', value: '#519839', label: 'Vert' },
  { type: 'color', value: '#b04632', label: 'Rouge' },
  { type: 'color', value: '#89609e', label: 'Violet' },
  { type: 'color', value: '#cd5a91', label: 'Rose' },
]

const PEXELS_SUGGESTIONS = ['Nature', 'Abstract', 'Architecture', 'Space', 'Ocean', 'Mountains', 'City', 'Minimal']

type SettingsTab = 'background' | 'members'

// ── Permission labels ─────────────────────────────────────────────────────────

type MemberPermission = 'full' | 'edit' | 'view'

const PERMISSION_LABELS: Record<MemberPermission, { label: string; description: string; icon: typeof Eye }> = {
  full: { label: 'Accès complet', description: 'Peut créer, éditer et supprimer', icon: PenLine },
  edit: { label: 'Éditeur', description: 'Peut créer et éditer, pas supprimer', icon: PenLine },
  view: { label: 'Lecteur', description: 'Consultation uniquement', icon: Eye },
}

// ── Component ─────────────────────────────────────────────────────────────────

interface BoardSettingsPanelProps {
  board: BoardDTO
  onClose: () => void
}

export default function BoardSettingsPanel({ board, onClose }: BoardSettingsPanelProps) {
  const { t } = useTranslation()
  const [tab, setTab] = useState<SettingsTab>('background')
  const updateBoard = useUpdateBoard(board.id)

  // ── Escape to close ─────────────────────────────────────────────────────────
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-md bg-[#192633] shadow-2xl flex flex-col h-full border-l border-slate-700/50 animate-in slide-in-from-right duration-200">

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-slate-400" />
            <h2 className="text-lg font-bold text-white">{t('boardSettings.title')}</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors" aria-label={t('common.close')}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ── Onglets ────────────────────────────────────────────────────────── */}
        <div className="flex border-b border-slate-700/50">
          {([['background', t('boardSettings.bgTab')], ['members', t('boardSettings.membersTab')]] as const).map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)}
              className={cn('flex-1 py-3 text-sm font-semibold transition-colors',
                tab === key ? 'text-white border-b-2 border-primary' : 'text-slate-400 hover:text-white'
              )}>
              {label}
            </button>
          ))}
        </div>

        {/* ── Contenu scrollable ─────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto">
          {tab === 'background' && (
            <BackgroundTab board={board} updateBoard={updateBoard} />
          )}
          {tab === 'members' && (
            <MembersTab board={board} />
          )}
        </div>
      </div>
    </div>
  )
}

// ── Onglet Arrière-plan ───────────────────────────────────────────────────────

function BackgroundTab({ board, updateBoard }: { board: BoardDTO; updateBoard: ReturnType<typeof useUpdateBoard> }) {
  const { t } = useTranslation()
  const [pexelsQuery, setPexelsQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(pexelsQuery), 400)
    return () => clearTimeout(t)
  }, [pexelsQuery])

  const { photos, loading: pexelsLoading, hasMore, loadMore } = usePexels(debouncedQuery)
  const photosRef = useRef<HTMLDivElement>(null)
  const handleScroll = useCallback(() => {
    const el = photosRef.current
    if (!el) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 80) loadMore()
  }, [loadMore])

  function selectPreset(type: 'color' | 'gradient', value: string) {
    updateBoard.mutate({ background: { type, value } })
  }

  function selectPhoto(url: string) {
    updateBoard.mutate({ background: { type: 'image', value: url } })
  }

  const currentValue = board.background.value

  return (
    <div className="p-5 space-y-6">
      {/* Aperçu actuel */}
      <div>
        <p className="text-sm font-semibold text-slate-300 mb-2">{t('createBoard.currentBg')}</p>
        <div className="w-full h-20 rounded-lg overflow-hidden ring-1 ring-white/10" style={bgPreviewStyle(board.background)} />
      </div>

      {/* Gradients */}
      <div>
        <p className="text-sm font-semibold text-slate-300 mb-3">{t('createBoard.gradients')}</p>
        <div className="grid grid-cols-4 gap-2">
          {GRADIENT_PRESETS.map((p) => (
            <button key={p.value} type="button" title={p.label} onClick={() => selectPreset('gradient', p.value)}
              className={cn('aspect-square rounded-lg transition-all hover:scale-105',
                currentValue === p.value ? 'ring-2 ring-primary ring-offset-2 ring-offset-[#192633]' : '')}
              style={{ background: p.value }} />
          ))}
        </div>
      </div>

      {/* Couleurs */}
      <div>
        <p className="text-sm font-semibold text-slate-300 mb-3">{t('createBoard.colorsLabel')}</p>
        <div className="grid grid-cols-6 gap-3">
          {COLOR_PRESETS.map((p) => (
            <button key={p.value} type="button" title={p.label} onClick={() => selectPreset('color', p.value)}
              className={cn('w-8 h-8 rounded-lg transition-all hover:scale-110',
                currentValue === p.value ? 'ring-2 ring-primary ring-offset-2 ring-offset-[#192633]' : '')}
              style={{ backgroundColor: p.value }} />
          ))}
        </div>
      </div>

      {/* Photos Pexels */}
      <div className="space-y-3">
        <p className="text-sm font-semibold text-slate-300">{t('createBoard.photosLabel')}</p>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          <input type="text" placeholder={t('createBoard.searchPhotos')} value={pexelsQuery} onChange={(e) => setPexelsQuery(e.target.value)}
            className="w-full bg-[#111a22] border border-slate-600 rounded-lg py-2 pl-8 pr-3 text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PEXELS_SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => setPexelsQuery(s)}
              className={cn('text-[10px] font-medium px-2 py-0.5 rounded-full border transition-colors',
                pexelsQuery === s ? 'bg-primary/20 border-primary/50 text-primary' : 'bg-[#111a22] border-slate-600 text-slate-400 hover:text-white hover:border-slate-400')}>
              {s}
            </button>
          ))}
        </div>
        <div ref={photosRef} onScroll={handleScroll} className="grid grid-cols-3 gap-1.5 max-h-[250px] overflow-y-auto rounded-lg">
          {photos.map((photo) => (
            <button key={photo.id} type="button" onClick={() => selectPhoto(photo.src.landscape)}
              className={cn('aspect-video rounded overflow-hidden relative group transition-all',
                currentValue === photo.src.landscape ? 'ring-2 ring-primary ring-offset-1 ring-offset-[#192633]' : 'hover:opacity-90')}>
              <img src={photo.src.small} alt={`Photo par ${photo.photographer}`} className="w-full h-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-end p-1">
                <span className="text-[8px] text-white/0 group-hover:text-white/80 truncate transition-colors">{photo.photographer}</span>
              </div>
            </button>
          ))}
          {pexelsLoading && <div className="col-span-3 flex justify-center py-4"><Loader2 className="h-5 w-5 text-slate-400 animate-spin" /></div>}
          {!pexelsLoading && photos.length === 0 && <p className="col-span-3 text-xs text-slate-500 text-center py-6">{t('common.noResults')}</p>}
        </div>
        <p className="text-[10px] text-slate-500 text-center">
          {t('createBoard.pexelsAttrib')} <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-300">Pexels</a>
        </p>
      </div>
    </div>
  )
}

// ── Onglet Membres ────────────────────────────────────────────────────────────

function MembersTab({ board }: { board: BoardDTO }) {
  const { t } = useTranslation()
  const { data: members = [], isLoading } = useBoardMembers(board.id)
  const removeMember = useRemoveMember(board.id)
  const [openMenu, setOpenMenu] = useState<string | null>(null)

  if (isLoading) {
    return <div className="p-5 text-sm text-slate-400">{t('boardSettings.membersLoading')}</div>
  }

  return (
    <div className="p-5 space-y-4">
      <p className="text-sm text-slate-400">
        {t('boardSettings.membersHint')}
      </p>

      <ul className="space-y-2">
        {members.map((m) => (
          <MemberRow key={m.userId} member={m} board={board} removeMember={removeMember} openMenu={openMenu} setOpenMenu={setOpenMenu} />
        ))}
      </ul>

      {members.length <= 1 && (
        <p className="text-xs text-slate-500 text-center pt-4">
          {t('boardSettings.noOtherMembers')}
        </p>
      )}
    </div>
  )
}

function MemberRow({ member, board, removeMember, openMenu, setOpenMenu }: {
  member: BoardMemberInfo
  board: BoardDTO
  removeMember: ReturnType<typeof useRemoveMember>
  openMenu: string | null
  setOpenMenu: (id: string | null) => void
}) {
  const isOwner = member.role === 'owner'
  const isOpen = openMenu === member.userId
  const { t } = useTranslation()

  return (
    <li className="flex items-center gap-3 bg-[#111a22] rounded-lg p-3 border border-slate-700/50">
      {/* Avatar */}
      <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary shrink-0">
        {member.name.charAt(0).toUpperCase()}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-white truncate">{member.name}</p>
          {isOwner && <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
        </div>
        <p className="text-xs text-slate-400 truncate">{member.email}</p>
      </div>

      {/* Actions (sauf owner) */}
      {!isOwner && (
        <div className="relative">
          <button onClick={() => setOpenMenu(isOpen ? null : member.userId)}
            className="text-xs text-slate-400 hover:text-white bg-[#233648] hover:bg-[#2a4258] px-2 py-1 rounded-md flex items-center gap-1 transition-colors">
            {member.role === 'member' ? 'Membre' : member.role}
            <ChevronDown className={cn('h-3 w-3 transition-transform', isOpen && 'rotate-180')} />
          </button>

          {isOpen && (
            <div className="absolute right-0 top-full mt-1 w-52 bg-[#1e2d3d] border border-slate-600/50 rounded-lg shadow-xl z-50 overflow-hidden">
              {/* Permissions (UI-only pour l'instant, extensible) */}
              {(['full', 'edit', 'view'] as MemberPermission[]).map((perm) => {
                const p = PERMISSION_LABELS[perm]
                const Icon = p.icon
                return (
                  <button key={perm}
                    onClick={() => setOpenMenu(null)}
                    className="w-full text-left px-3 py-2 hover:bg-[#233648] transition-colors flex items-start gap-2">
                    <Icon className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm text-white">{p.label}</p>
                      <p className="text-[10px] text-slate-400">{p.description}</p>
                    </div>
                  </button>
                )
              })}
              <div className="border-t border-slate-600/50" />
              <button
                onClick={() => {
                  removeMember.mutate(member.userId)
                  setOpenMenu(null)
                }}
                disabled={removeMember.isPending}
                className="w-full text-left px-3 py-2 hover:bg-red-500/10 transition-colors flex items-center gap-2 text-red-400 hover:text-red-300">
                <Trash2 className="h-4 w-4 shrink-0" />
                <span className="text-sm">{t('boardSettings.removeFromBoard')}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

// ── Helper ────────────────────────────────────────────────────────────────────

function bgPreviewStyle(bg: { type: string; value: string }): React.CSSProperties {
  if (bg.type === 'gradient') return { background: bg.value }
  if (bg.type === 'image') return { backgroundImage: `url(${bg.value})`, backgroundSize: 'cover', backgroundPosition: 'center' }
  return { backgroundColor: bg.value }
}
