import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
  rectIntersection,
  type DragStartEvent,
  type DragEndEvent,
  type CollisionDetection,
} from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { cn } from '@/lib/utils'
import { useBoardStore } from '@/stores/boardStore'
import { useCreateColumn, useReorderColumns } from '@/hooks/useColumns'
import { useMoveCard } from '@/hooks/useCards'
import { useIsMobile } from '@/hooks/useIsMobile'
import ColumnPanel from './ColumnPanel'
import CardItem from './CardItem'
import MobileKanbanView from './MobileKanbanView'
import type { BoardDTO, CardDTO } from '@/types/api'

const AddColumnSchema = z.object({ title: z.string().min(1).max(100) })
type AddColumnForm = z.infer<typeof AddColumnSchema>

interface KanbanCanvasProps {
  board: BoardDTO
  isOwner: boolean
  onCardClick: (card: CardDTO) => void
}

export default function KanbanCanvas({ board, isOwner, onCardClick }: KanbanCanvasProps) {
  const isMobile = useIsMobile()
  const columns = useBoardStore((s) => s.columns)
  const cards = useBoardStore((s) => s.cards)
  const boardState = useBoardStore((s) => s.board)

  const [addingColumn, setAddingColumn] = useState(false)
  const addInputRef = useRef<HTMLInputElement>(null)

  // ── État drag actif ─────────────────────────────────────────────────────────
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeType, setActiveType] = useState<'column' | 'card' | null>(null)

  const createColumn = useCreateColumn()
  const reorderColumns = useReorderColumns()
  const moveCard = useMoveCard()

  // Capteurs : pointer pour desktop, touch pour mobile (avec délai pour éviter les faux drags)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  )

  /**
   * Stratégie de collision custom :
   * - Si on drag une COLONNE → ne considérer que les droppables de type 'column'
   *   et utiliser closestCenter (meilleur pour horizontal)
   * - Si on drag une CARTE → utiliser rectIntersection (meilleur pour cartes entre colonnes)
   */
  const customCollisionDetection: CollisionDetection = (args) => {
    const draggingType = args.active.data.current?.type

    if (draggingType === 'column') {
      // Filtrer pour ne garder que les droppable containers de type 'column'
      const columnContainers = args.droppableContainers.filter(
        (c) => c.data.current?.type === 'column'
      )
      return closestCenter({ ...args, droppableContainers: columnContainers })
    }

    // Pour les cartes, utiliser rectIntersection (détection plus naturelle)
    return rectIntersection(args)
  }

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddColumnForm>({
    resolver: zodResolver(AddColumnSchema),
    defaultValues: { title: '' },
  })

  useEffect(() => {
    if (addingColumn) addInputRef.current?.focus()
  }, [addingColumn])

  async function onAddColumn(data: AddColumnForm) {
    await createColumn.mutateAsync({ boardId: board.id, title: data.title })
    reset()
    setAddingColumn(false)
  }

  // Ordre des colonnes depuis le store (reflète les mises à jour optimistes)
  const columnOrder = boardState?.columnOrder ?? board.columnOrder

  // ── Handlers drag ───────────────────────────────────────────────────────────

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(active.id as string)
    setActiveType(active.data.current?.type ?? null)
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null)
    setActiveType(null)

    if (!over || active.id === over.id) return

    const activeData = active.data.current
    const overData = over.data.current

    // ── Réordonner les colonnes ─────────────────────────────────────────────
    if (activeData?.type === 'column') {
      if (overData?.type !== 'column') return
      const oldIndex = columnOrder.indexOf(active.id as string)
      const newIndex = columnOrder.indexOf(over.id as string)
      if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return
      reorderColumns.mutate({
        boardId: board.id,
        columnOrder: arrayMove(columnOrder, oldIndex, newIndex),
      })
      return
    }

    // ── Déplacer une carte ──────────────────────────────────────────────────
    if (activeData?.type === 'card') {
      const activeCard = activeData.card as CardDTO
      const fromColumnId = activeCard.columnId

      let toColumnId: string
      let newIndex: number

      if (overData?.type === 'card') {
        // Cible : une carte → récupère sa colonne
        const overCard = overData.card as CardDTO
        toColumnId = overCard.columnId
        const toCol = columns[toColumnId]
        newIndex = toCol ? toCol.cardOrder.indexOf(over.id as string) : 0
      } else if (overData?.type === 'column') {
        // Cible : une colonne (vide ou en-tête) → insérer en fin
        toColumnId = over.id as string
        const toCol = columns[toColumnId]
        newIndex = toCol ? toCol.cardOrder.length : 0
      } else {
        return
      }

      if (newIndex < 0) newIndex = 0

      moveCard.mutate({
        boardId: board.id,
        cardId: activeCard.id,
        fromColumnId,
        toColumnId,
        newIndex,
      })
    }
  }

  // Éléments actifs pour le DragOverlay
  const activeCard = activeType === 'card' && activeId ? cards[activeId] : null
  const activeColumn = activeType === 'column' && activeId ? columns[activeId] : null

  // ── Mode smartphone : colonnes empilées verticalement avec fold/unfold ────
  if (isMobile) {
    return <MobileKanbanView board={board} isOwner={isOwner} onCardClick={onCardClick} />
  }

  // ── Mode tablette / desktop : kanban horizontal avec drag & drop ───────────
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={customCollisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex justify-center w-full h-full">
        <div className="flex items-start gap-2 sm:gap-3 h-full overflow-x-auto p-2 sm:p-4 pb-4 sm:pb-6 w-4/5">
          {/* Colonnes dans l'ordre via SortableContext horizontal */}
          <SortableContext items={columnOrder} strategy={horizontalListSortingStrategy}>
            {columnOrder.map((colId) => {
              const col = columns[colId]
              if (!col) return null
              return (
                <ColumnPanel
                  key={colId}
                  column={col}
                  boardId={board.id}
                  isOwner={isOwner}
                  onCardClick={onCardClick}
                />
              )
            })}
          </SortableContext>

          {/* Formulaire / Bouton ajout de colonne */}
          {addingColumn ? (
            <div className="flex-shrink-0 w-[80vw] sm:w-96 bg-muted/50 border border-border rounded-xl p-3 space-y-2">
              <form onSubmit={handleSubmit(onAddColumn)}>
                <input
                  ref={addInputRef}
                  {...register('title')}
                  placeholder="Titre de la colonne…"
                  autoComplete="off"
                  className={cn(
                    'w-full text-sm bg-background border rounded px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-ring mb-2',
                    errors.title && 'border-destructive'
                  )}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      reset()
                      setAddingColumn(false)
                    }
                  }}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={createColumn.isPending}
                    className="px-3 py-1.5 text-xs rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
                  >
                    {createColumn.isPending ? 'Ajout…' : 'Ajouter'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      reset()
                      setAddingColumn(false)
                    }}
                    className="text-muted-foreground hover:text-foreground text-lg leading-none transition-colors"
                  >
                    ×
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <button
              onClick={() => setAddingColumn(true)}
              className="flex-shrink-0 w-[80vw] sm:w-96 flex items-center justify-center gap-2 rounded-xl border border-dashed border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 h-12 text-sm transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Ajouter une colonne
            </button>
          )}
        </div>
      </div>

      {/* DragOverlay — clone visuel flottant pendant le drag */}
      {createPortal(
        <DragOverlay dropAnimation={{ duration: 180, easing: 'ease' }}>
          {activeCard && (
            <CardItem card={activeCard} onClick={() => { }} overlay />
          )}
          {activeColumn && (
            <ColumnPanel
              column={activeColumn}
              boardId={board.id}
              isOwner={isOwner}
              onCardClick={() => { }}
              overlay
            />
          )}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  )
}
