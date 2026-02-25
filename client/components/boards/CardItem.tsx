import type { CSSProperties } from 'react'
import { CSS } from '@dnd-kit/utilities'
import { useSortable } from '@dnd-kit/sortable'
import { cn } from '@/lib/utils'
import { useUpdateCard } from '@/hooks/useCards'
import { Check } from 'lucide-react'
import type { CardDTO } from '@/types/api'

interface CardItemProps {
  card: CardDTO
  onClick: (card: CardDTO) => void
  /** Rendu en tant que clone visuel dans le DragOverlay (désactive useSortable) */
  overlay?: boolean
}

function formatDeadline(iso: string): { text: string; overdue: boolean } {
  const date = new Date(iso)
  const now = new Date()
  const overdue = date < now
  const text = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  return { text, overdue }
}

export default function CardItem({ card, onClick, overlay = false }: CardItemProps) {
  const deadline = card.deadline ? formatDeadline(card.deadline) : null
  const updateCard = useUpdateCard()

  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: 'card', card },
    disabled: overlay,
  })

  const style: CSSProperties = overlay
    ? { boxShadow: '0 8px 24px rgba(0,0,0,0.18)', rotate: '2deg' }
    : {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
      }

  function handleToggleDone(e: React.MouseEvent) {
    e.stopPropagation()
    updateCard.mutate({
      boardId: card.boardId,
      cardId: card.id,
      isDone: !card.isDone,
    })
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onClick(card)}
      className={cn(
        'group/card relative bg-card border border-border rounded-lg px-3 py-2.5 text-sm',
        'hover:border-primary/50 hover:shadow-md transition-all cursor-grab active:cursor-grabbing',
        'space-y-2',
        overlay && 'shadow-2xl ring-2 ring-primary/40 cursor-grabbing rotate-1',
        card.isDone && 'opacity-75'
      )}
      {...(overlay ? {} : { ...attributes, ...listeners })}
    >
      {/* ── Cercle Done (style Trello) ──────────────────────────────────────── */}
      <button
        type="button"
        onClick={handleToggleDone}
        className={cn(
          'absolute top-2 right-2 z-10 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all',
          card.isDone
            ? 'bg-emerald-500 border-emerald-500'
            : 'bg-black/80 border-white/60 opacity-0 group-hover/card:opacity-100',
        )}
        title={card.isDone ? 'Marquer comme non fait' : 'Marquer comme fait'}
      >
        {card.isDone && <Check className="h-3 w-3 text-gray-800 stroke-[3]" />}
      </button>
      {/* Labels */}
      {card.labels.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {card.labels.map((label, i) => (
            <span
              key={i}
              className="inline-block h-1.5 rounded-full min-w-[2rem]"
              style={{ backgroundColor: label.color }}
              title={label.text}
            />
          ))}
        </div>
      )}

      {/* Titre */}
      <p className="font-medium leading-snug line-clamp-3">{card.title}</p>

      {/* Méta : deadline + assignees */}
      {(deadline || card.assignees.length > 0) && (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {/* Deadline */}
          {deadline && (
            <span
              className={cn(
                'flex items-center gap-1 text-xs',
                deadline.overdue
                  ? 'text-destructive font-medium'
                  : 'text-muted-foreground'
              )}
            >
              <svg
                className="w-3.5 h-3.5 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              {deadline.text}
            </span>
          )}

          {/* Assignees avatars */}
          {card.assignees.length > 0 && (
            <div className="flex -space-x-1.5 ml-auto">
              {card.assignees.slice(0, 3).map((uid, i) => (
                <div
                  key={i}
                  className="w-6 h-6 rounded-full bg-primary/20 border border-card flex items-center justify-center text-[10px] font-medium text-primary"
                  title={uid}
                >
                  {uid.charAt(0).toUpperCase()}
                </div>
              ))}
              {card.assignees.length > 3 && (
                <div className="w-6 h-6 rounded-full bg-muted border border-card flex items-center justify-center text-[10px] font-medium text-muted-foreground">
                  +{card.assignees.length - 3}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
