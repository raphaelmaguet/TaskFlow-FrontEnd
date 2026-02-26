import { useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBoard } from '@/hooks/useBoards'
import { useBoardStore } from '@/stores/boardStore'
import { useAuth } from '@/lib/authContext'
import { useEffect, useState } from 'react'
import { useBoardSocket } from '@/hooks/useBoardSocket'
import BoardHeader from '@/components/boards/BoardHeader'
import KanbanCanvas from '@/components/boards/KanbanCanvas'
import CardModal from '@/components/boards/CardModal'
import type { CardDTO } from '@/types/api'

export default function BoardPage() {
  const { t } = useTranslation()
  const { boardId } = useParams<{ boardId: string }>()
  const { user } = useAuth()
  const { data: board, isLoading, isError } = useBoard(boardId)
  const setBoard = useBoardStore((s) => s.setBoard)
  const reset = useBoardStore((s) => s.reset)

  useEffect(() => {
    if (board) setBoard(board)
    return () => { reset() }
  }, [board, setBoard, reset])

  const isOwner = !!(user && board && user.supabaseId === board.ownerId)

  // Connexion socket.io temps-réel pour ce board
  useBoardSocket(boardId)

  const [searchParams, setSearchParams] = useSearchParams()
  const [activeCard, setActiveCard] = useState<CardDTO | null>(null)

  // Ouvre automatiquement une carte si ?card=xxx est dans l'URL (ex: depuis notification)
  useEffect(() => {
    const cardIdParam = searchParams.get('card')
    if (!cardIdParam || !board) return

    // Chercher la carte dans toutes les colonnes du board
    for (const col of board.columns) {
      const found = col.cards.find((c) => c.id === cardIdParam)
      if (found) {
        setActiveCard(found)
        // Nettoyer le query param pour ne pas ré-ouvrir au prochain render
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev)
          next.delete('card')
          return next
        }, { replace: true })
        break
      }
    }
  }, [board, searchParams, setSearchParams])

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="h-14 bg-muted animate-pulse" />
        <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
          {t('board.loading')}
        </div>
      </div>
    )
  }

  if (isError || !board) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="font-semibold text-destructive">{t('board.notFound')}</p>
            <p className="text-sm text-muted-foreground">
              {t('board.notFoundDetail')}
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Style de fond appliqué à tout le board
  function getPageBgStyle(): React.CSSProperties {
    const { type, value } = board.background
    if (type === 'gradient') return { background: value }
    if (type === 'image')
      return {
        backgroundImage: `url(${value})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        filter: 'brightness(0.45)',
      }
    return { backgroundColor: value }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden relative">
      {/* Fond avec atténuation pour les images */}
      <div className="absolute inset-0 z-0" style={getPageBgStyle()} />

      <div className="relative z-10 flex flex-col h-full overflow-hidden">
        <BoardHeader board={board} />

        {/* Canvas Kanban */}
        <div className="flex-1 overflow-hidden">
          <KanbanCanvas board={board} isOwner={isOwner} onCardClick={setActiveCard} />
        </div>

        {/* Modale de détail/édition de carte */}
        {activeCard && (
          <CardModal
            card={activeCard}
            boardId={board.id}
            onClose={() => setActiveCard(null)}
          />
        )}
      </div>
    </div>
  )
}

