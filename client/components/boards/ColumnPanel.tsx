import { useState, useRef, useEffect } from 'react'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { cn } from '@/lib/utils'
import { useUpdateColumn, useDeleteColumn } from '@/hooks/useColumns'
import { useCreateCard } from '@/hooks/useCards'
import CardItem from './CardItem'
import type { ColumnWithCardsDTO, CardDTO } from '@/types/api'

const TitleSchema = z.object({ title: z.string().min(1).max(100) })
type TitleForm = z.infer<typeof TitleSchema>

const AddCardSchema = z.object({ title: z.string().min(1).max(200) })
type AddCardForm = z.infer<typeof AddCardSchema>

interface ColumnPanelProps {
  column: ColumnWithCardsDTO
  boardId: string
  isOwner: boolean
  onCardClick: (card: CardDTO) => void
  /** Rendu en tant que clone visuel dans le DragOverlay */
  overlay?: boolean
}

export default function ColumnPanel({ column, boardId, isOwner, onCardClick, overlay = false }: ColumnPanelProps) {
  const { t } = useTranslation()
  const [editingTitle, setEditingTitle] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [addingCard, setAddingCard] = useState(false)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const addCardRef = useRef<HTMLTextAreaElement>(null)

  const updateColumn = useUpdateColumn()
  const deleteColumn = useDeleteColumn()
  const createCard = useCreateCard()

  // ── Drag & drop (colonne entière) ──────────────────────────────────────────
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
    disabled: overlay,
  })

  const columnStyle: CSSProperties = overlay
    ? { boxShadow: '0 12px 32px rgba(0,0,0,0.20)', opacity: 0.95 }
    : {
      transform: CSS.Transform.toString(transform),
      transition,
      opacity: isDragging ? 0.4 : 1,
      zIndex: isDragging ? 20 : undefined,
    }

  const titleForm = useForm<TitleForm>({
    resolver: zodResolver(TitleSchema),
    defaultValues: { title: column.title },
  })

  const addCardForm = useForm<AddCardForm>({
    resolver: zodResolver(AddCardSchema),
    defaultValues: { title: '' },
  })

  useEffect(() => {
    if (editingTitle) titleInputRef.current?.select()
  }, [editingTitle])

  useEffect(() => {
    if (addingCard) addCardRef.current?.focus()
  }, [addingCard])

  useEffect(() => {
    titleForm.reset({ title: column.title })
  }, [column.title]) // eslint-disable-line react-hooks/exhaustive-deps

  async function onSaveTitle(data: TitleForm) {
    if (data.title !== column.title) {
      await updateColumn.mutateAsync({ boardId, columnId: column.id, title: data.title })
    }
    setEditingTitle(false)
  }

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    await deleteColumn.mutateAsync({ boardId, columnId: column.id })
  }

  async function onAddCard(data: AddCardForm) {
    await createCard.mutateAsync({ boardId, columnId: column.id, title: data.title })
    addCardForm.reset()
    setAddingCard(false)
  }

  return (
    <div
      ref={setNodeRef}
      style={columnStyle}
      className="flex-shrink-0 w-[80vw] sm:w-96 flex flex-col rounded-xl bg-muted/50 border border-border max-h-full"
    >
      {/* En-tête de colonne */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2 gap-2">
        {/* Poignée de déplacement */}
        <button
          type="button"
          className="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground/40 hover:text-muted-foreground/80 transition-colors -ml-1 touch-none"
          aria-label={t('column.moveColumn')}
          {...(overlay ? {} : { ...attributes, ...listeners })}
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm0 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm0 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm8-12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm0 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm0 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0z" />
          </svg>
        </button>
        {editingTitle ? (
          <form
            onSubmit={titleForm.handleSubmit(onSaveTitle)}
            className="flex-1"
            onBlur={titleForm.handleSubmit(onSaveTitle)}
          >
            <input
              ref={titleInputRef}
              {...titleForm.register('title')}
              className={cn(
                'w-full font-semibold text-sm bg-background border rounded px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-ring',
                titleForm.formState.errors.title && 'border-destructive'
              )}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  titleForm.reset({ title: column.title })
                  setEditingTitle(false)
                }
              }}
            />
          </form>
        ) : (
          <h3
            className="flex-1 font-semibold text-sm truncate cursor-pointer hover:bg-muted rounded px-2 py-0.5 -mx-2 transition-colors"
            onClick={() => setEditingTitle(true)}
            title={t('column.clickToRename')}
          >
            {column.title}
          </h3>
        )}

        <span className="text-xs text-muted-foreground shrink-0">{column.cards.length}</span>

        {isOwner && (
          <button
            onClick={handleDelete}
            disabled={deleteColumn.isPending}
            className={cn(
              'shrink-0 text-xs rounded px-1.5 py-0.5 transition-colors disabled:opacity-50',
              confirmDelete
                ? 'bg-destructive text-destructive-foreground hover:bg-destructive/80'
                : 'text-muted-foreground hover:text-destructive hover:bg-destructive/10'
            )}
            title={confirmDelete ? t('column.confirmDeleteCol') : t('column.deleteCol')}
            onBlur={() => setConfirmDelete(false)}
          >
            {confirmDelete ? '✓ Confirmer' : '×'}
          </button>
        )}
      </div>

      {/* Liste des cartes */}
      <div className="flex-1 overflow-y-auto scrollbar-hide scroll-hint-bottom px-2 pb-1 space-y-1.5 min-h-[2rem]">
        {column.cards.length === 0 && !addingCard && (
          <div className="text-xs text-muted-foreground text-center py-3 border border-dashed border-border/50 rounded-lg">
            {t('column.noCards')}
          </div>
        )}
        <SortableContext items={column.cardOrder} strategy={verticalListSortingStrategy}>
          {column.cards.map((card) => (
            <CardItem key={card.id} card={card} onClick={onCardClick} />
          ))}
        </SortableContext>
      </div>

      {/* Formulaire ajout de carte inline */}
      {addingCard ? (
        <div className="px-2 pb-2 pt-1 space-y-2">
          <form onSubmit={addCardForm.handleSubmit(onAddCard)}>
            <textarea
              ref={addCardRef}
              {...addCardForm.register('title')}
              placeholder={t('column.cardPlaceholder')}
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
                'w-full text-sm border rounded px-3 py-1.5 bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none',
                addCardForm.formState.errors.title && 'border-destructive'
              )}
            />
            <div className="flex items-center gap-2 mt-1.5">
              <button
                type="submit"
                disabled={createCard.isPending}
                className="px-3 py-1.5 text-xs rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {createCard.isPending ? t('column.adding') : t('column.add')}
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
        <div className="px-2 pb-2 pt-1">
          <button
            onClick={() => setAddingCard(true)}
            className="w-full flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg px-3 py-2 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('column.addCard')}
          </button>
        </div>
      )}
    </div>
  )
}
