import { useEffect, useRef, useState, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, UserCircle, Plus, Eye, EyeOff, Trash2, ListChecks } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useUpdateCard, useDeleteCard } from '@/hooks/useCards'
import { useBoardMembers, type BoardMemberInfo } from '@/hooks/useBoards'
import type { CardDTO, CardLabelDTO, ChecklistItemDTO } from '@/types/api'

// ── Presets labels ────────────────────────────────────────────────────────────

const LABEL_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899',
]

// ── Schema ────────────────────────────────────────────────────────────────────

const CardFormSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional().default(''),
  startDate: z.string().optional().default(''),
  deadline: z.string().optional().default(''),
})

type CardForm = z.infer<typeof CardFormSchema>

// ── Props ─────────────────────────────────────────────────────────────────────

interface CardModalProps {
  card: CardDTO
  boardId: string
  onClose: () => void
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function CardModal({ card, boardId, onClose }: CardModalProps) {
  const { t } = useTranslation()
  const updateCard = useUpdateCard()
  const deleteCard = useDeleteCard()
  const { data: members = [] } = useBoardMembers(boardId)

  // Labels state (local copy — saved on form submit)
  const [labels, setLabels] = useState<CardLabelDTO[]>(card.labels)
  const [newLabelText, setNewLabelText] = useState('')
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0])

  // Assignees state (local copy)
  const [assignees, setAssignees] = useState<string[]>(card.assignees)

  // Checklist / Planificateur state
  const [checklist, setChecklist] = useState<ChecklistItemDTO[]>(card.checklist ?? [])
  const [showPlanificateur, setShowPlanificateur] = useState<boolean>((card.checklist ?? []).length > 0)
  const [hideDone, setHideDone] = useState(false)

  const dialogRef = useRef<HTMLDivElement>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<CardForm>({
    resolver: zodResolver(CardFormSchema),
    defaultValues: {
      title: card.title,
      description: card.description ?? '',
      startDate: card.startDate ? card.startDate.slice(0, 10) : '',
      deadline: card.deadline ? card.deadline.slice(0, 10) : '',
    },
  })

  // Fermeture sur Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  async function onSubmit(data: CardForm) {
    await updateCard.mutateAsync({
      boardId,
      cardId: card.id,
      title: data.title,
      description: data.description,
      startDate: data.startDate ? `${data.startDate}T00:00:00.000Z` : null,
      deadline: data.deadline ? `${data.deadline}T12:00:00.000Z` : null,
      labels,
      assignees,
      checklist: showPlanificateur ? checklist.filter((i) => i.text.trim() !== '') : [],
    })
    onClose()
  }

  async function handleDelete() {
    if (!confirm(t('card.deleteConfirm'))) return
    await deleteCard.mutateAsync({ boardId, cardId: card.id, columnId: card.columnId })
    onClose()
  }

  function addLabel() {
    const text = newLabelText.trim()
    if (!text) return
    setLabels((prev) => [...prev, { text, color: newLabelColor }])
    setNewLabelText('')
  }

  function removeLabel(index: number) {
    setLabels((prev) => prev.filter((_, i) => i !== index))
  }

  function toggleAssignee(userId: string) {
    setAssignees((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    )
  }

  // ── Checklist helpers ─────────────────────────────────────────────────────
  function addChecklistItem() {
    setChecklist((prev) => [
      ...prev,
      { id: crypto.randomUUID(), text: '', isDone: false },
    ])
  }

  function updateChecklistItem(id: string, changes: Partial<ChecklistItemDTO>) {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...changes } : item))
    )
  }

  function removeChecklistItem(id: string) {
    setChecklist((prev) => prev.filter((item) => item.id !== id))
  }

  function removePlanificateur() {
    setChecklist([])
    setShowPlanificateur(false)
  }

  const checklistDone = checklist.filter((i) => i.isDone).length
  const checklistTotal = checklist.length
  const checklistPercent = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0

  const visibleChecklist = hideDone ? checklist.filter((i) => !i.isDone) : checklist

  const hasChanges =
    isDirty ||
    JSON.stringify(labels) !== JSON.stringify(card.labels) ||
    JSON.stringify(assignees) !== JSON.stringify(card.assignees) ||
    JSON.stringify(checklist) !== JSON.stringify(card.checklist ?? [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-start justify-center bg-black/50 backdrop-blur-sm sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-modal-title"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-2xl bg-card rounded-xl shadow-2xl my-0 sm:my-8 min-h-screen sm:min-h-0 max-h-screen sm:max-h-[90vh] flex flex-col"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
          {/* Header */}
          <div className="flex items-start gap-3 p-4 sm:p-6 pb-4 border-b border-border shrink-0">
            <div className="flex-1 space-y-1">
              <label htmlFor="card-title" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                {card.title ? '' : t('card.description')}
              </label>
              <input
                id="card-title"
                type="text"
                {...register('title')}
                className={cn(
                  'w-full font-semibold text-lg bg-transparent focus:outline-none focus:ring-2 focus:ring-ring rounded px-1 -mx-1',
                  errors.title && 'ring-2 ring-destructive rounded'
                )}
              />
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 text-muted-foreground hover:text-foreground text-2xl leading-none transition-colors mt-0.5"
            >
              ×
            </button>
          </div>

          <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-[1fr_200px] gap-4 sm:gap-6 overflow-y-auto scrollbar-hide flex-1">
            {/* Colonne principale */}
            <div className="space-y-5">
              {/* ── Planificateur (checklist) ──────────────────────────────────── */}
              {showPlanificateur && (
                <div className="space-y-3 border border-border rounded-lg p-4 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ListChecks className="h-4 w-4 text-primary" />
                      <p className="text-sm font-semibold">{t('card.planner')}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setHideDone((v) => !v)}
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-muted"
                        title={hideDone ? t('card.planner') : t('card.planner')}
                      >
                        {hideDone ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={removePlanificateur}
                        className="flex items-center gap-1 text-xs text-destructive hover:text-destructive/80 transition-colors px-2 py-1 rounded hover:bg-destructive/10"
                        title={t('common.delete')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Barre de progression */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{checklistDone}/{checklistTotal} terminé{checklistDone > 1 ? 's' : ''}</span>
                      <span>{checklistPercent}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${checklistPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Items */}
                  <div className="space-y-0.5">
                    {visibleChecklist.map((item) => (
                      <ChecklistItemRow
                        key={item.id}
                        item={item}
                        members={members}
                        onChange={(changes) => updateChecklistItem(item.id, changes)}
                        onRemove={() => removeChecklistItem(item.id)}
                      />
                    ))}
                    {hideDone && checklistDone > 0 && (
                      <p className="text-xs text-muted-foreground italic pl-6 pt-1">
                        {checklistDone} élément{checklistDone > 1 ? 's' : ''} terminé{checklistDone > 1 ? 's' : ''} masqué{checklistDone > 1 ? 's' : ''}
                      </p>
                    )}
                  </div>

                  {/* Ajouter un item */}
                  <button
                    type="button"
                    onClick={addChecklistItem}
                    className="flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition-colors pt-1"
                  >
                    <Plus className="h-4 w-4" />
                    {t('card.checklistAdd')}
                  </button>
                </div>
              )}

              {/* Bouton pour activer le Planificateur s'il n'est pas visible */}
              {!showPlanificateur && (
                <button
                  type="button"
                  onClick={() => setShowPlanificateur(true)}
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground border border-dashed border-border rounded-lg px-4 py-2.5 w-full hover:bg-muted/50 transition-colors"
                >
                  <ListChecks className="h-4 w-4" />
                  {t('card.planner')}
                </button>
              )}

              {/* Description */}
              <div className="space-y-1.5">
                <label htmlFor="card-desc" className="text-sm font-medium">
                  {t('card.description')}
                </label>
                <textarea
                  id="card-desc"
                  rows={5}
                  placeholder={t('card.descriptionPlaceholder')}
                  {...register('description')}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>

              {/* Labels */}
              <div className="space-y-2">
                <p className="text-sm font-medium">{t('card.labels')}</p>
                {labels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {labels.map((label, i) => (
                      <span
                        key={i}
                        className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full text-white font-medium"
                        style={{ backgroundColor: label.color }}
                      >
                        {label.text}
                        <button
                          type="button"
                          onClick={() => removeLabel(i)}
                          className="opacity-70 hover:opacity-100 leading-none"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    {LABEL_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewLabelColor(color)}
                        className={cn(
                          'w-5 h-5 rounded-full transition-transform hover:scale-110',
                          newLabelColor === color && 'ring-2 ring-offset-1 ring-foreground scale-110'
                        )}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <input
                    type="text"
                    value={newLabelText}
                    onChange={(e) => setNewLabelText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addLabel()
                      }
                    }}
                    placeholder={t('card.newLabelPlaceholder')}
                    className="flex-1 min-w-0 text-sm border rounded px-2 py-1 bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button
                    type="button"
                    onClick={addLabel}
                    className="text-sm px-2.5 py-1 rounded border border-border hover:bg-muted transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-5 overflow-visible min-w-0">
              {/* Start Date */}
              <div className="space-y-1.5">
                <label htmlFor="card-start-date" className="text-sm font-medium">
                  Date de début
                </label>
                <input
                  id="card-start-date"
                  type="date"
                  {...register('startDate')}
                  className="w-full max-w-full min-w-0 text-sm border rounded px-2 py-1.5 bg-background focus:outline-none focus:ring-2 focus:ring-ring [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                />
              </div>

              {/* Deadline */}
              <div className="space-y-1.5">
                <label htmlFor="card-deadline" className="text-sm font-medium">
                  {t('card.dueDate')}
                </label>
                <input
                  id="card-deadline"
                  type="date"
                  {...register('deadline')}
                  className="w-full max-w-full min-w-0 text-sm border rounded px-2 py-1.5 bg-background focus:outline-none focus:ring-2 focus:ring-ring [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                />
              </div>

              {/* Assignees */}
              <div className="space-y-1.5">
                <p className="text-sm font-medium">{t('card.assignees')}</p>
                {members.length === 0 && (
                  <p className="text-xs text-muted-foreground">{t('board.members')}</p>
                )}
                <ul className="space-y-1.5">
                  {members.map((m) => {
                    const checked = assignees.includes(m.userId)
                    return (
                      <li key={m.userId}>
                        <label className="flex items-center gap-2 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAssignee(m.userId)}
                            className="rounded border-border"
                          />
                          <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary shrink-0">
                            {m.name.charAt(0).toUpperCase()}
                          </div>
                          <span className={cn('text-sm truncate', checked && 'font-medium')}>
                            {m.name}
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-t border-border shrink-0">
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleteCard.isPending}
              className="text-sm text-destructive hover:text-destructive/80 transition-colors disabled:opacity-50"
            >
              {t('common.delete')}
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 text-sm rounded-md border border-border hover:bg-muted transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={!hasChanges || updateCard.isPending}
                className="px-4 py-1.5 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {updateCard.isPending ? t('card.saving') : t('card.save')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── ChecklistItemRow ──────────────────────────────────────────────────────────

function ChecklistItemRow({ item, members, onChange, onRemove }: {
  item: ChecklistItemDTO
  members: BoardMemberInfo[]
  onChange: (changes: Partial<ChecklistItemDTO>) => void
  onRemove: () => void
}) {
  const { t } = useTranslation()
  const [showAssign, setShowAssign] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)
  const assignedMember = members.find((m) => m.userId === item.assigneeId)

  // F9: Debounced auto-height adjustment to optimize performance
  const adjustTextareaHeight = (textarea: HTMLTextAreaElement) => {
    textarea.style.height = 'auto'
    // Max height: 200px (approx 6-7 lines)
    const newHeight = Math.min(textarea.scrollHeight, 200)
    textarea.style.height = `${newHeight}px`
  }

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange({ text: e.currentTarget.value })

    // F9: Debounce height calculation
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      if (textareaRef.current) {
        adjustTextareaHeight(textareaRef.current)
      }
    }, 50)
  }

  // Adjust on mount and when item text changes
  useEffect(() => {
    if (textareaRef.current) {
      adjustTextareaHeight(textareaRef.current)
    }
  }, [item.text])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  return (
    <div className={cn(
      'flex items-start gap-2 group/item rounded-md px-2 py-1.5 -mx-2 transition-colors hover:bg-muted/60',
      item.isDone && 'opacity-60'
    )}>
      {/* Checkbox */}
      <input
        type="checkbox"
        checked={item.isDone}
        onChange={() => onChange({ isDone: !item.isDone })}
        className="mt-1 rounded border-border shrink-0"
      />

      {/* Text - F2: No arbitrary height cap, F3: Allow resize, F5: Use Tailwind, F7: Aria-label, F10: Set line-height */}
      <textarea
        ref={textareaRef}
        value={item.text}
        onChange={handleTextChange}
        placeholder={t('card.checklistPlaceholder') || "Élément…"}
        aria-label={t('card.checklistItemText') || "Contenu de l'élément de liste"}
        className={cn(
          'flex-1 text-sm bg-transparent focus:outline-none focus:ring-1 focus:ring-ring rounded px-1 resize-vertical overflow-hidden min-h-[1.5rem]',
          item.isDone && 'line-through text-muted-foreground'
        )}
        style={{
          lineHeight: '1.5rem',
          fontFamily: 'inherit'
        }}
        rows={1}
      />

      {/* Assignee selector */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setShowAssign((v) => !v)}
          className={cn(
            'h-6 rounded-full flex items-center gap-1 transition-colors text-xs',
            assignedMember
              ? 'bg-primary/15 text-primary px-2'
              : 'text-muted-foreground opacity-0 group-hover/item:opacity-100 hover:text-foreground px-1'
          )}
          title={t('card.assign')}
        >
          {assignedMember ? (
            <>
              <span className="w-4 h-4 rounded-full bg-primary/20 flex items-center justify-center text-[9px] font-bold text-primary shrink-0">
                {assignedMember.name.charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:inline max-w-[60px] truncate">{assignedMember.name.split(' ')[0]}</span>
            </>
          ) : (
            <UserCircle className="h-4 w-4" />
          )}
        </button>

        {showAssign && (
          <div className="absolute right-0 top-full mt-1 w-44 bg-card border border-border rounded-lg shadow-xl z-50 py-1 max-h-48 overflow-y-auto">
            <button
              type="button"
              onClick={() => { onChange({ assigneeId: undefined }); setShowAssign(false) }}
              className="w-full text-left px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted transition-colors"
            >
              — Aucun
            </button>
            {members.map((m) => (
              <button
                key={m.userId}
                type="button"
                onClick={() => { onChange({ assigneeId: m.userId }); setShowAssign(false) }}
                className={cn(
                  'w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition-colors flex items-center gap-2',
                  item.assigneeId === m.userId && 'bg-primary/10 text-primary font-medium'
                )}
              >
                <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-[9px] font-bold text-primary shrink-0">
                  {m.name.charAt(0).toUpperCase()}
                </div>
                <span className="truncate">{m.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Remove */}
      <button
        type="button"
        onClick={onRemove}
        className="text-muted-foreground opacity-0 group-hover/item:opacity-100 hover:text-destructive transition-all shrink-0 mt-0.5"
        title={t('common.delete')}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
