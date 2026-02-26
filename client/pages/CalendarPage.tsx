/**
 * Vue calendrier — ÉPIC-08
 * Vues : Mois / Semaine / Jour
 * Drag & drop des cartes entre jours + depuis la sidebar
 * Sidebar : cartes sans deadline, recherche globale, ajout de carte
 */
import { useState, useMemo, useEffect, useCallback, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  parseISO,
} from 'date-fns'
import { fr as dateFnsFr } from 'date-fns/locale'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  X,
  Calendar,
  Columns2,
  LayoutGrid,
  GripVertical,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { cn } from '@/lib/utils'
import { useCalendarCards, type CalendarCard } from '@/hooks/useCalendarCards'
import { useCreateCard, useUpdateCard } from '@/hooks/useCards'
import CardModal from '@/components/boards/CardModal'
import type { CardDTO, BoardWithColumnsDTO } from '@/types/api'

// ── Types ─────────────────────────────────────────────────────────────────────

type CalendarView = 'month' | 'week' | 'day'

// ── Helpers ───────────────────────────────────────────────────────────────────

const DAY_HEADERS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

function getBoardColor(bg: { type: string; value: string }): string {
  if (bg.type === 'color') return bg.value
  if (bg.type === 'gradient') {
    const m = bg.value.match(/#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}/)
    return m ? m[0] : '#6366f1'
  }
  return '#6366f1'
}

function navigateDate(date: Date, view: CalendarView, dir: 1 | -1): Date {
  if (view === 'month') return dir === 1 ? addMonths(date, 1) : subMonths(date, 1)
  if (view === 'week') return dir === 1 ? addWeeks(date, 1) : subWeeks(date, 1)
  return dir === 1 ? addDays(date, 1) : subDays(date, 1)
}

function formatTitle(date: Date, view: CalendarView): string {
  if (view === 'month') return format(date, 'MMMM yyyy', { locale: dateFnsFr })
  if (view === 'week') {
    const s = startOfWeek(date, { weekStartsOn: 1 })
    const e = endOfWeek(date, { weekStartsOn: 1 })
    if (s.getMonth() === e.getMonth())
      return `${format(s, 'd')} – ${format(e, 'd MMMM yyyy', { locale: dateFnsFr })}`
    return `${format(s, 'd MMM', { locale: dateFnsFr })} – ${format(e, 'd MMM yyyy', { locale: dateFnsFr })}`
  }
  return format(date, 'EEEE d MMMM yyyy', { locale: dateFnsFr })
}

// ── AddCard Modal ─────────────────────────────────────────────────────────────

const AddCardSchema = z.object({
  title: z.string().min(1).max(200),
  boardId: z.string().min(1),
  columnId: z.string().min(1),
  deadline: z.string().optional(),
})
type AddCardForm = z.infer<typeof AddCardSchema>

interface AddCardModalProps {
  defaultDate?: string
  boardsWithColumns: BoardWithColumnsDTO[]
  onClose: () => void
}

function AddCardModal({ defaultDate, boardsWithColumns, onClose }: AddCardModalProps) {
  const { t } = useTranslation()
  const createCard = useCreateCard()
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<AddCardForm>({
    resolver: zodResolver(AddCardSchema),
    defaultValues: { title: '', boardId: '', columnId: '', deadline: defaultDate ?? '' },
  })
  const selectedBoardId = watch('boardId')
  const selectedBoard = boardsWithColumns.find((b) => b.id === selectedBoardId)

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onClose])

  async function onSubmit(data: AddCardForm) {
    await createCard.mutateAsync({ boardId: data.boardId, columnId: data.columnId, title: data.title })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-md bg-card rounded-xl shadow-2xl border border-border overflow-visible">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-base">Nouvelle carte</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-5 flex flex-col gap-4">
          {/* Titre */}
          <div>
            <label className="text-sm font-medium block mb-1">Titre <span className="text-destructive">*</span></label>
            <input autoFocus type="text" placeholder="Nom de la carte" {...register('title')}
              className={cn('w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring', errors.title && 'border-destructive')} />
            {errors.title && <p className="text-xs text-destructive mt-1">{errors.title.message}</p>}
          </div>
          {/* Board */}
          <div>
            <label className="text-sm font-medium block mb-1">Board <span className="text-destructive">*</span></label>
            <select {...register('boardId')}
              className={cn('w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring', errors.boardId && 'border-destructive')}>
              <option value="">— Sélectionner un board —</option>
              {boardsWithColumns.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
            </select>
            {errors.boardId && <p className="text-xs text-destructive mt-1">{errors.boardId.message}</p>}
          </div>
          {/* Colonne */}
          <div>
            <label className="text-sm font-medium block mb-1">Colonne <span className="text-destructive">*</span></label>
            <select {...register('columnId')} disabled={!selectedBoardId}
              className={cn('w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50', errors.columnId && 'border-destructive')}>
              <option value="">— Sélectionner une colonne —</option>
              {selectedBoard?.columns.map((col) => <option key={col.id} value={col.id}>{col.title}</option>)}
            </select>
            {errors.columnId && <p className="text-xs text-destructive mt-1">{errors.columnId.message}</p>}
          </div>
          {/* Date */}
          <div>
            <label className="text-sm font-medium block mb-1">Date limite</label>
            <input type="date" {...register('deadline')}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          {/* Actions */}
          <div className="flex gap-3 justify-end pt-1">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm rounded-md border border-border hover:bg-muted transition-colors">{t('common.cancel')}</button>
            <button type="submit" disabled={isSubmitting || createCard.isPending}
              className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
              {createCard.isPending ? t('createBoard.creating') : t('createBoard.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Drag helpers ──────────────────────────────────────────────────────────────

const DRAG_TYPE = 'application/x-calendar-card'

function startDrag(e: DragEvent, card: CalendarCard) {
  e.dataTransfer.setData(DRAG_TYPE, JSON.stringify({ cardId: card.id, boardId: card.boardId }))
  e.dataTransfer.effectAllowed = 'move'
}

// ── CardChip ──────────────────────────────────────────────────────────────────

function CardChip({ card, onClick }: { card: CalendarCard; onClick: () => void }) {
  const color = getBoardColor(card.boardBackground)
  return (
    <div
      draggable
      onDragStart={(e) => startDrag(e, card)}
      onClick={onClick}
      className="w-full text-left text-xs px-2 py-1 rounded truncate font-medium leading-snug transition-opacity hover:opacity-80 cursor-grab active:cursor-grabbing flex items-center gap-1 group"
      style={{ backgroundColor: `${color}22`, color, borderLeft: `4px solid ${color}` }}
      title={`${card.title} — ${card.boardTitle} / ${card.columnTitle}`}>
      <GripVertical className="h-3 w-3 opacity-0 group-hover:opacity-50 shrink-0 transition-opacity" />
      <span className="truncate">{card.title}</span>
    </div>
  )
}

// ── Vue Mois ──────────────────────────────────────────────────────────────────

function MonthView({ currentDate, cards, onCardClick, onDayClick, onDropCard }: {
  currentDate: Date; cards: CalendarCard[]
  onCardClick: (c: CalendarCard) => void; onDayClick: (d: Date) => void
  onDropCard: (cardId: string, boardId: string, date: Date) => void
}) {
  const [dragOverDay, setDragOverDay] = useState<string | null>(null)
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 }),
  })

  function handleDragOver(e: DragEvent, day: Date) {
    if (!e.dataTransfer.types.includes(DRAG_TYPE)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverDay(day.toISOString())
  }

  function handleDrop(e: DragEvent, day: Date) {
    e.preventDefault()
    setDragOverDay(null)
    const raw = e.dataTransfer.getData(DRAG_TYPE)
    if (!raw) return
    const { cardId, boardId } = JSON.parse(raw)
    onDropCard(cardId, boardId, day)
  }

  return (
    <>
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-[#233648] bg-slate-50 dark:bg-[#111a22] shrink-0">
        {DAY_HEADERS.map((d) => (
          <div key={d} className="py-3 text-center text-sm font-semibold text-slate-500 dark:text-slate-400 select-none">{d}</div>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-[#1a2632]">
        <div className="grid grid-cols-7" style={{ gridTemplateRows: `repeat(${Math.ceil(days.length / 7)}, minmax(120px, 1fr))` }}>
          {days.map((day, idx) => {
            const dayCards = cards.filter((c) => isSameDay(parseISO(c.deadline!), day))
            const inMonth = isSameMonth(day, currentDate)
            const todayDay = isToday(day)
            const MAX = 3
            const extra = dayCards.length - MAX
            const isDragOver = dragOverDay === day.toISOString()
            return (
              <div key={day.toISOString()}
                onDragOver={(e) => handleDragOver(e, day)}
                onDragLeave={() => setDragOverDay(null)}
                onDrop={(e) => handleDrop(e, day)}
                className={cn(
                  'bg-white dark:bg-[#111a22] border-b border-slate-200 dark:border-[#233648] p-2 min-h-[120px] flex flex-col gap-1 transition-colors cursor-pointer',
                  idx % 7 !== 6 && 'border-r',
                  inMonth ? 'hover:bg-slate-50 dark:hover:bg-[#16202a]' : 'opacity-50',
                  isDragOver && 'bg-primary/10 dark:bg-primary/20 ring-2 ring-inset ring-primary/40',
                )}
                onClick={() => onDayClick(day)}>
                <span className={cn(
                  'text-sm font-medium p-1 size-7 flex items-center justify-center rounded-full shrink-0 select-none self-start',
                  todayDay ? 'bg-primary text-white shadow-lg shadow-primary/30'
                    : inMonth ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400',
                )}>{format(day, 'd')}</span>
                {dayCards.slice(0, MAX).map((card) => (
                  <span key={card.id} onClick={(e) => { e.stopPropagation(); onCardClick(card) }}>
                    <CardChip card={card} onClick={() => onCardClick(card)} />
                  </span>
                ))}
                {extra > 0 && (
                  <span className="text-xs text-slate-400 font-medium pl-1 hover:text-primary cursor-pointer select-none">
                    +{extra} autre{extra > 1 ? 's' : ''}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

// ── Vue Semaine ───────────────────────────────────────────────────────────────

function WeekView({ currentDate, cards, onCardClick, onDayClick, onDropCard }: {
  currentDate: Date; cards: CalendarCard[]
  onCardClick: (c: CalendarCard) => void; onDayClick: (d: Date) => void
  onDropCard: (cardId: string, boardId: string, date: Date) => void
}) {
  const [dragOverDay, setDragOverDay] = useState<string | null>(null)
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 })
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  function handleDragOver(e: DragEvent, day: Date) {
    if (!e.dataTransfer.types.includes(DRAG_TYPE)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverDay(day.toISOString())
  }

  function handleDrop(e: DragEvent, day: Date) {
    e.preventDefault()
    setDragOverDay(null)
    const raw = e.dataTransfer.getData(DRAG_TYPE)
    if (!raw) return
    const { cardId, boardId } = JSON.parse(raw)
    onDropCard(cardId, boardId, day)
  }

  return (
    <>
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-[#233648] bg-slate-50 dark:bg-[#111a22] shrink-0">
        {days.map((day, idx) => (
          <div key={day.toISOString()}
            className={cn('py-3 text-center select-none', idx !== 6 && 'border-r border-slate-200 dark:border-[#233648]')}>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">{format(day, 'EEE', { locale: dateFnsFr })}</p>
            <span className={cn(
              'mt-1 mx-auto flex items-center justify-center size-8 rounded-full text-base font-bold',
              isToday(day) ? 'bg-primary text-white' : 'text-slate-700 dark:text-slate-300',
            )}>{format(day, 'd')}</span>
          </div>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-[#1a2632]">
        <div className="grid grid-cols-7 min-h-full">
          {days.map((day, idx) => {
            const dayCards = cards.filter((c) => isSameDay(parseISO(c.deadline!), day))
            const isDragOver = dragOverDay === day.toISOString()
            return (
              <div key={day.toISOString()}
                onDragOver={(e) => handleDragOver(e, day)}
                onDragLeave={() => setDragOverDay(null)}
                onDrop={(e) => handleDrop(e, day)}
                className={cn(
                  'bg-white dark:bg-[#111a22] p-2 flex flex-col gap-1 min-h-[200px] transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-[#16202a]',
                  idx !== 6 && 'border-r border-slate-200 dark:border-[#233648]',
                  isDragOver && 'bg-primary/10 dark:bg-primary/20 ring-2 ring-inset ring-primary/40',
                )}
                onClick={() => onDayClick(day)}>
                {dayCards.length === 0 && !isDragOver && (
                  <span className="text-xs text-slate-300 dark:text-slate-600 italic select-none mt-4 text-center">—</span>
                )}
                {isDragOver && dayCards.length === 0 && (
                  <span className="text-xs text-primary italic select-none mt-4 text-center">Déposer ici</span>
                )}
                {dayCards.map((card) => (
                  <span key={card.id} onClick={(e) => { e.stopPropagation(); onCardClick(card) }}>
                    <CardChip card={card} onClick={() => onCardClick(card)} />
                  </span>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

// ── Vue Jour ──────────────────────────────────────────────────────────────────

function DayView({ currentDate, cards, onCardClick, onAddCard }: {
  currentDate: Date; cards: CalendarCard[]
  onCardClick: (c: CalendarCard) => void; onAddCard: () => void
}) {
  const dayCards = cards.filter((c) => isSameDay(parseISO(c.deadline!), currentDate))
  return (
    <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-[#1a2632] p-4">
      <div className="max-w-xl mx-auto">
        <div className="bg-white dark:bg-[#111a22] rounded-xl border border-slate-200 dark:border-[#233648] overflow-hidden">
          <div className={cn('px-5 py-4 border-b border-slate-200 dark:border-[#233648] flex items-center gap-3',
            isToday(currentDate) && 'bg-primary/5')}>
            <span className={cn('size-10 rounded-full flex items-center justify-center text-lg font-bold shrink-0',
              isToday(currentDate) ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-[#233648] text-slate-700 dark:text-slate-300')}>
              {format(currentDate, 'd')}
            </span>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white capitalize">
                {format(currentDate, 'EEEE', { locale: dateFnsFr })}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {format(currentDate, 'd MMMM yyyy', { locale: dateFnsFr })}
              </p>
            </div>
            {isToday(currentDate) && (
              <span className="ml-auto text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">Aujourd'hui</span>
            )}
          </div>
          <div className="p-4 flex flex-col gap-2">
            {dayCards.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-8">Aucune échéance ce jour</p>
            ) : dayCards.map((card) => {
              const color = getBoardColor(card.boardBackground)
              return (
                <button key={card.id} onClick={() => onCardClick(card)}
                  className="w-full text-left p-3 rounded-lg transition-colors hover:opacity-90"
                  style={{ backgroundColor: `${color}15`, borderLeft: `4px solid ${color}` }}>
                  <p className="text-sm font-medium" style={{ color }}>{card.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{card.boardTitle} · {card.columnTitle}</p>
                </button>
              )
            })}
          </div>
          <div className="px-4 pb-4">
            <button onClick={onAddCard}
              className="w-full py-2 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2">
              <Plus className="h-4 w-4" />Ajouter une carte pour ce jour
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Sidebar cards ─────────────────────────────────────────────────────────────

function SidebarCard({ card, onClick }: { card: CalendarCard; onClick: () => void }) {
  const color = getBoardColor(card.boardBackground)
  return (
    <div
      draggable
      onDragStart={(e) => startDrag(e, card)}
      onClick={onClick}
      className="w-full text-left bg-white dark:bg-[#233648] p-3 rounded-lg shadow-sm border border-slate-200 dark:border-transparent hover:border-primary/50 transition-all cursor-grab active:cursor-grabbing group">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
        <GripVertical className="h-3 w-3 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity ml-auto shrink-0" />
      </div>
      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{card.title}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{card.boardTitle} · {card.columnTitle}</p>
    </div>
  )
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

function CalendarSidebar({ allCards, unscheduledCards, onCardClick, onAddCard }: {
  allCards: CalendarCard[]; unscheduledCards: CalendarCard[]
  onCardClick: (c: CalendarCard) => void; onAddCard: () => void
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')

  const filteredUnscheduled = useMemo(() => {
    if (!query.trim()) return unscheduledCards
    const q = query.toLowerCase()
    return unscheduledCards.filter((c) => c.title.toLowerCase().includes(q) || c.boardTitle.toLowerCase().includes(q))
  }, [unscheduledCards, query])

  const filteredScheduled = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return allCards.filter((c) => c.title.toLowerCase().includes(q) || c.boardTitle.toLowerCase().includes(q))
  }, [allCards, query])

  const hasResults = filteredUnscheduled.length > 0 || filteredScheduled.length > 0

  return (
    <aside className="w-80 shrink-0 border-l border-slate-200 dark:border-[#233648] bg-slate-50 dark:bg-[#18232e] flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-[#233648] bg-white dark:bg-[#111a22]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            Non planifiées
            <span className="bg-slate-100 dark:bg-[#233648] text-slate-500 dark:text-slate-400 text-xs font-semibold px-2 py-0.5 rounded-full">
              {unscheduledCards.length}
            </span>
          </h3>
        </div>
        {/* Recherche */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          <input type="text" placeholder="Rechercher…" value={query} onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-slate-100 dark:bg-[#233648] border-none rounded-md py-1.5 pl-8 pr-8 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:ring-1 focus:ring-primary outline-none" />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Corps scrollable */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
        {/* Résultats de recherche : cartes planifiées matchant la query */}
        {query && filteredScheduled.length > 0 && (
          <>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">Planifiées</p>
            {filteredScheduled.map((c) => <SidebarCard key={c.id} card={c} onClick={() => onCardClick(c)} />)}
          </>
        )}

        {/* Cartes non planifiées */}
        {filteredUnscheduled.length > 0 && (
          <>
            {query && <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">Non planifiées</p>}
            {filteredUnscheduled.map((c) => <SidebarCard key={c.id} card={c} onClick={() => onCardClick(c)} />)}
          </>
        )}

        {/* Aucun résultat */}
        {query && !hasResults && (
          <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-8">{t('common.noResults')}</p>
        )}

        {/* Liste vide sans recherche */}
        {!query && unscheduledCards.length === 0 && (
          <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-8 px-4">{t('calendar.noCards')} 🎉</p>
        )}
      </div>

      {/* Footer : créer une carte */}
      <div className="p-3 border-t border-slate-200 dark:border-[#233648] bg-white dark:bg-[#111a22]">
        <button onClick={onAddCard}
          className="w-full py-2 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2">
          <Plus className="h-4 w-4" />{t('column.addCard')}
        </button>
      </div>
    </aside>
  )
}

// ── Page principale ───────────────────────────────────────────────────────────

export default function CalendarPage() {
  const { t } = useTranslation()
  const [view, setView] = useState<CalendarView>('month')
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date())
  const [activeCard, setActiveCard] = useState<CalendarCard | null>(null)
  const [showAddCard, setShowAddCard] = useState(false)
  const [addCardDefaultDate, setAddCardDefaultDate] = useState<string | undefined>()
  const { cards, unscheduledCards, boardsWithColumns, isLoading } = useCalendarCards()
  const updateCardMutation = useUpdateCard()

  function openAddCard(date?: Date) {
    setAddCardDefaultDate(date ? format(date, 'yyyy-MM-dd') : undefined)
    setShowAddCard(true)
  }

  /** Appelé quand une carte est déposée sur un jour */
  const handleDropCard = useCallback(
    (cardId: string, boardId: string, date: Date) => {
      const newDeadline = `${format(date, 'yyyy-MM-dd')}T12:00:00.000Z`
      updateCardMutation.mutate(
        { boardId, cardId, deadline: newDeadline },
      )
    },
    [updateCardMutation],
  )

  return (
    <div className="flex h-full overflow-hidden bg-white dark:bg-[#111a22]">

      {/* ── Zone principale (calendrier) ─────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-[#233648] shrink-0">
          {/* Gauche : navigation */}
          <div className="flex items-center gap-4">
            <div className="flex items-center bg-slate-100 dark:bg-[#233648] rounded-lg p-1">
              <button onClick={() => setCurrentDate((d) => navigateDate(d, view, -1))}
                className="p-1.5 hover:bg-white dark:hover:bg-[#111a22] rounded-md transition-colors text-slate-600 dark:text-slate-300" aria-label="Précédent">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button onClick={() => setCurrentDate((d) => navigateDate(d, view, 1))}
                className="p-1.5 hover:bg-white dark:hover:bg-[#111a22] rounded-md transition-colors text-slate-600 dark:text-slate-300" aria-label="Suivant">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white capitalize">
              {formatTitle(currentDate, view)}
            </h2>
            <button onClick={() => setCurrentDate(new Date())}
              className="text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-primary border border-slate-200 dark:border-[#233648] px-3 py-1.5 rounded-lg transition-colors">
              Aujourd'hui
            </button>
          </div>

          {/* Droite : toggle vue + Nouveau */}
          <div className="flex items-center gap-3">
            {/* Toggle vue */}
            <div className="hidden md:flex items-center bg-slate-100 dark:bg-[#233648] rounded-lg p-1">
              {([['month', t('calendar.month'), LayoutGrid], ['week', t('calendar.week'), Columns2], ['day', t('calendar.day'), Calendar]] as const).map(([v, label, Icon]) => (
                <button key={v} onClick={() => setView(v)}
                  className={cn('px-3 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-1.5',
                    view === v
                      ? 'bg-white dark:bg-[#111a22] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white')}>
                  <Icon className="h-3.5 w-3.5" />{label}
                </button>
              ))}
            </div>

            {/* Bouton Nouveau */}
            <button onClick={() => openAddCard(view === 'day' ? currentDate : undefined)}
              className="bg-primary hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors">
              <Plus className="h-4 w-4" />Nouveau
            </button>
          </div>
        </div>

        {/* Chargement */}
        {isLoading && (
          <div className="flex-1 flex items-center justify-center bg-slate-100 dark:bg-[#1a2632]">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        )}

        {/* Vues */}
        {!isLoading && view === 'month' && (
          <MonthView currentDate={currentDate} cards={cards} onCardClick={setActiveCard} onDayClick={(d) => openAddCard(d)} onDropCard={handleDropCard} />
        )}
        {!isLoading && view === 'week' && (
          <WeekView currentDate={currentDate} cards={cards} onCardClick={setActiveCard} onDayClick={(d) => openAddCard(d)} onDropCard={handleDropCard} />
        )}
        {!isLoading && view === 'day' && (
          <DayView currentDate={currentDate} cards={cards} onCardClick={setActiveCard} onAddCard={() => openAddCard(currentDate)} />
        )}
      </div>

      {/* ── Sidebar droite : cartes non planifiées ───────────────────────────── */}
      <CalendarSidebar
        allCards={cards}
        unscheduledCards={unscheduledCards}
        onCardClick={setActiveCard}
        onAddCard={() => openAddCard()}
      />

      {/* ── Modales ───────────────────────────────────────────────────────────── */}
      {activeCard && (
        <CardModal card={activeCard as CardDTO} boardId={activeCard.boardId} onClose={() => setActiveCard(null)} />
      )}
      {showAddCard && (
        <AddCardModal defaultDate={addCardDefaultDate} boardsWithColumns={boardsWithColumns} onClose={() => setShowAddCard(false)} />
      )}
    </div>
  )
}
