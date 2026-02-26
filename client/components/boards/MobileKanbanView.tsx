import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  DndContext,
  DragOverlay,
  TouchSensor,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronRight, Plus, GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useBoardStore } from '@/stores/boardStore'
import { useCreateColumn, useReorderColumns } from '@/hooks/useColumns'
import { useCreateCard } from '@/hooks/useCards'
import CardItem from './CardItem'
import type { BoardDTO, CardDTO, ColumnWithCardsDTO } from '@/types/api'

// ── Schemas ───────────────────────────────────────────────────────────────────

const AddColumnSchema = z.object({ title: z.string().min(1).max(100) })
type AddColumnForm = z.infer<typeof AddColumnSchema>

const AddCardSchema = z.object({ title: z.string().min(1).max(200) })
type AddCardForm = z.infer<typeof AddCardSchema>

// ── Props ─────────────────────────────────────────────────────────────────────

interface MobileKanbanViewProps {
  board: BoardDTO
  isOwner: boolean
  onCardClick: (card: CardDTO) => void
}

// ── Component principal ───────────────────────────────────────────────────────

export default function MobileKanbanView({ board, isOwner, onCardClick }: MobileKanbanViewProps) {
  const columns = useBoardStore((s) => s.columns)
  const boardState = useBoardStore((s) => s.board)
  const columnOrder = boardState?.columnOrder ?? board.columnOrder

  // Par défaut, la première colonne est dépliée, les autres pliées
  const [expandedColumns, setExpandedColumns] = useState<Set<string>>(() => {
    const first = columnOrder[0]
    return first ? new Set([first]) : new Set()
  })

  const [addingColumn, setAddingColumn] = useState(false)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const addInputRef = useRef<HTMLInputElement>(null)
  const createColumn = useCreateColumn()
  const reorderColumns = useReorderColumns()

  // Touch sensor avec délai pour distinguer tap (fold) et drag
  const sensors = useSensors(
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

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

  function toggleColumn(colId: string) {
    setExpandedColumns((prev) => {
      const next = new Set(prev)
      if (next.has(colId)) {
        next.delete(colId)
      } else {
        next.add(colId)
      }
      return next
    })
  }

  async function onAddColumn(data: AddColumnForm) {
    await createColumn.mutateAsync({ boardId: board.id, title: data.title })
    reset()
    setAddingColumn(false)
  }

  function handleDragStart({ active }: DragStartEvent) {
    setDraggingId(active.id as string)
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setDraggingId(null)
    if (!over || active.id === over.id) return
    const oldIndex = columnOrder.indexOf(active.id as string)
    const newIndex = columnOrder.indexOf(over.id as string)
    if (oldIndex < 0 || newIndex < 0) return
    reorderColumns.mutate({
      boardId: board.id,
      columnOrder: arrayMove(columnOrder, oldIndex, newIndex),
    })
  }

  const draggingColumn = draggingId ? columns[draggingId] : null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col h-full overflow-y-auto p-2 pb-20 space-y-2">
        <SortableContext items={columnOrder} strategy={verticalListSortingStrategy}>
          {columnOrder.map((colId) => {
            const col = columns[colId]
            if (!col) return null
            const isExpanded = expandedColumns.has(colId)
            return (
              <MobileColumn
                key={colId}
                column={col}
                boardId={board.id}
                isOwner={isOwner}
                isExpanded={isExpanded}
                onToggle={() => toggleColumn(colId)}
                onCardClick={onCardClick}
              />
            )
          })}
        </SortableContext>

        {/* Ajout de colonne */}
        {addingColumn ? (
          <div className="bg-muted/50 border border-border rounded-xl p-3 space-y-2">
            <form onSubmit={handleSubmit(onAddColumn)}>
              <input
                ref={addInputRef}
                {...register('title')}
                placeholder="Titre de la colonne…"
                autoComplete="off"
                className={cn(
                  'w-full text-sm bg-background border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring',
                  errors.title && 'border-destructive'
                )}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    reset()
                    setAddingColumn(false)
                  }
                }}
              />
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="submit"
                  disabled={createColumn.isPending}
                  className="px-3 py-1.5 text-xs rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {createColumn.isPending ? 'Ajout…' : 'Ajouter'}
                </button>
                <button
                  type="button"
                  onClick={() => { reset(); setAddingColumn(false) }}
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
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 h-12 text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajouter une colonne
          </button>
        )}
      </div>

      {/* DragOverlay — clone visuel pendant le drag */}
      {createPortal(
        <DragOverlay dropAnimation={{ duration: 180, easing: 'ease' }}>
          {draggingColumn && (
            <div className="rounded-xl bg-muted/90 border border-primary/40 shadow-2xl px-3 py-3 flex items-center gap-2 opacity-95">
              <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
              <h3 className="font-semibold text-sm truncate flex-1">{draggingColumn.title}</h3>
              <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5 font-medium shrink-0">
                {draggingColumn.cards.length}
              </span>
            </div>
          )}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  )
}

// ── Colonne pliable mobile ────────────────────────────────────────────────────

interface MobileColumnProps {
  column: ColumnWithCardsDTO
  boardId: string
  isOwner: boolean
  isExpanded: boolean
  onToggle: () => void
  onCardClick: (card: CardDTO) => void
}

function MobileColumn({ column, boardId, isOwner, isExpanded, onToggle, onCardClick }: MobileColumnProps) {
  const [addingCard, setAddingCard] = useState(false)
  const addCardRef = useRef<HTMLTextAreaElement>(null)
  const createCard = useCreateCard()

  // Drag & drop sortable
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: { type: 'column' },
  })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 20 : undefined,
  }

  const addCardForm = useForm<AddCardForm>({
    resolver: zodResolver(AddCardSchema),
    defaultValues: { title: '' },
  })

  useEffect(() => {
    if (addingCard) addCardRef.current?.focus()
  }, [addingCard])

  async function onAddCard(data: AddCardForm) {
    await createCard.mutateAsync({ boardId, columnId: column.id, title: data.title })
    addCardForm.reset()
    setAddingCard(false)
  }

  const doneCount = column.cards.filter((c) => c.isDone).length

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl bg-muted/50 border border-border overflow-hidden"
    >
      {/* En-tête avec poignée de drag + toggle */}
      <div className="flex items-center">
        {/* Poignée de drag */}
        <button
          type="button"
          className="shrink-0 pl-2 pr-1 py-3 cursor-grab active:cursor-grabbing text-muted-foreground/40 hover:text-muted-foreground/80 transition-colors touch-none"
          aria-label="Déplacer la colonne"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-4 h-4" />
        </button>

        {/* Zone cliquable pour fold/unfold */}
        <button
          onClick={onToggle}
          className="flex-1 flex items-center gap-2 pr-3 py-3 hover:bg-muted/80 transition-colors active:bg-muted min-w-0"
        >
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          )}
          <h3 className="font-semibold text-sm truncate flex-1 text-left">
            {column.title}
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            {doneCount > 0 && (
              <span className="text-[10px] text-emerald-600 bg-emerald-500/10 rounded-full px-1.5 py-0.5 font-medium">
                {doneCount}✓
              </span>
            )}
            <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5 font-medium">
              {column.cards.length}
            </span>
          </div>
        </button>
      </div>

      {/* Contenu pliable */}
      {isExpanded && (
        <div className="px-2 pb-2 space-y-1.5">
          {column.cards.length === 0 && !addingCard && (
            <div className="text-xs text-muted-foreground text-center py-4 border border-dashed border-border/50 rounded-lg">
              Aucune carte
            </div>
          )}

          {column.cards.map((card) => (
            <CardItem key={card.id} card={card} onClick={onCardClick} />
          ))}

          {/* Formulaire ajout de carte */}
          {addingCard ? (
            <div className="pt-1 space-y-2">
              <form onSubmit={addCardForm.handleSubmit(onAddCard)}>
                <textarea
                  ref={addCardRef}
                  {...addCardForm.register('title')}
                  placeholder="Titre de la carte…"
                  rows={2}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      addCardForm.handleSubmit(onAddCard)()
                    }
                    if (e.key === 'Escape') {
                      addCardForm.reset()
                      setAddingCard(false)
                    }
                  }}
                  className={cn(
                    'w-full text-sm border rounded px-3 py-2 bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none',
                    addCardForm.formState.errors.title && 'border-destructive'
                  )}
                />
                <div className="flex items-center gap-2 mt-1.5">
                  <button
                    type="submit"
                    disabled={createCard.isPending}
                    className="px-3 py-1.5 text-xs rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
                  >
                    {createCard.isPending ? 'Ajout…' : 'Ajouter'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { addCardForm.reset(); setAddingCard(false) }}
                    className="text-muted-foreground hover:text-foreground text-lg leading-none transition-colors"
                  >
                    ×
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <button
              onClick={() => setAddingCard(true)}
              className="w-full flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg px-3 py-2.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter une carte
            </button>
          )}
        </div>
      )}
    </div>
  )
}
