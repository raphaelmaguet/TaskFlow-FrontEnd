import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBoards, useArchivedBoards, useUnarchiveBoard, useDeleteBoard } from '@/hooks/useBoards'
import BoardCard from '@/components/boards/BoardCard'
import CreateBoardModal from '@/components/boards/CreateBoardModal'
import { cn } from '@/lib/utils'
import { Archive, RotateCcw, Trash2 } from 'lucide-react'

export default function DashboardPage() {
  const { t } = useTranslation()
  const { data: boards, isLoading, isError } = useBoards()
  const { data: archivedBoards, isLoading: archLoading } = useArchivedBoards()
  const unarchiveBoard = useUnarchiveBoard()
  const deleteBoard = useDeleteBoard()
  const [showCreate, setShowCreate] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const archivedCount = archivedBoards?.length ?? 0

  return (
    <div className="max-w-screen-xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <h1 className="text-xl sm:text-2xl font-bold">{t('dashboard.title')}</h1>
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Bouton Archives */}
          <button
            onClick={() => setShowArchived((v) => !v)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-md text-sm transition-colors border',
              showArchived
                ? 'bg-muted border-border text-foreground'
                : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          >
            <Archive className="w-4 h-4" />
            {t('dashboard.archives')}
            {archivedCount > 0 && (
              <span className="bg-muted-foreground/20 text-xs font-semibold px-1.5 py-0.5 rounded-full">
                {archivedCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('dashboard.newBoard')}
          </button>
        </div>
      </div>

      {/* États */}
      {isLoading && (
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 text-destructive text-sm p-4">
          {t('dashboard.loadError')}
        </div>
      )}

      {!isLoading && !isError && boards && boards.length === 0 && !showArchived && (
        <div className="rounded-lg border border-dashed border-border p-16 text-center">
          <p className="text-muted-foreground text-sm mb-4">{t('dashboard.empty')}</p>
          <button
            onClick={() => setShowCreate(true)}
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors"
          >
            {t('dashboard.createFirst')}
          </button>
        </div>
      )}

      {!isLoading && !isError && boards && boards.length > 0 && (
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {boards.map((board) => (
            <BoardCard key={board.id} board={board} />
          ))}
          {/* Tile "Ajouter un board" */}
          <button
            onClick={() => setShowCreate(true)}
            className="h-28 rounded-lg border border-dashed border-border hover:bg-muted transition-colors text-muted-foreground text-sm flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            {t('dashboard.new')}
          </button>
        </div>
      )}

      {/* ── Section Boards archivés ─────────────────────────────────────────── */}
      {showArchived && (
        <div className="mt-10">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-muted-foreground">
            <Archive className="w-5 h-5" />
            {t('dashboard.archivedBoards')}
          </h2>

          {archLoading && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-28 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          )}

          {!archLoading && archivedCount === 0 && (
            <div className="rounded-lg border border-dashed border-border p-10 text-center">
              <p className="text-sm text-muted-foreground">{t('dashboard.noArchived')}</p>
            </div>
          )}

          {!archLoading && archivedBoards && archivedBoards.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {archivedBoards.map((board) => (
                <ArchivedBoardCard
                  key={board.id}
                  board={board}
                  onUnarchive={() => unarchiveBoard.mutate(board.id)}
                  isPending={unarchiveBoard.isPending}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal création */}
      {showCreate && <CreateBoardModal onClose={() => setShowCreate(false)} />}
    </div>
  )
}

// ── Carte de board archivé ──────────────────────────────────────────────────

function getBoardBgStyle(board: { background: { type: string; value: string } }): React.CSSProperties {
  const { type, value } = board.background
  if (type === 'gradient') return { background: value }
  if (type === 'image') return { backgroundImage: `url(${value})`, backgroundSize: 'cover', backgroundPosition: 'center' }
  return { backgroundColor: value }
}

function ArchivedBoardCard({ board, onUnarchive, isPending }: {
  board: { id: string; title: string; background: { type: string; value: string }; members: { userId: string; role: string }[] }
  onUnarchive: () => void
  isPending: boolean
}) {
  const { t } = useTranslation()
  return (
    <div
      className="relative flex flex-col justify-between rounded-lg overflow-hidden h-28 p-3 group"
      style={getBoardBgStyle(board)}
    >
      {/* Overlay assombrissant */}
      <div className="absolute inset-0 bg-black/50 group-hover:bg-black/40 transition-colors" />

      <span className="relative z-10 font-semibold text-white/70 text-sm leading-snug line-clamp-2">
        {board.title}
      </span>

      {/* Actions */}
      <div className="relative z-10 flex items-center gap-2 justify-end">
        <button
          onClick={onUnarchive}
          disabled={isPending}
          className="flex items-center gap-1 text-xs text-white/80 hover:text-white bg-white/20 hover:bg-white/30 rounded-md px-2 py-1 transition-colors disabled:opacity-50"
          title={t('dashboard.restore')}
        >
          <RotateCcw className="w-3 h-3" />
          {t('dashboard.restore')}
        </button>
      </div>
    </div>
  )
}

