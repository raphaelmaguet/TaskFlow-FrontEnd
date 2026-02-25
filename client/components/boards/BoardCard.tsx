import { Link } from 'react-router-dom'
import type { BoardDTO } from '@/types/api'
import { cn } from '@/lib/utils'

interface BoardCardProps {
  board: BoardDTO
}

/** Rendu en CSS inline pour supporter les couleurs et gradients dynamiques. */
function getBoardBgStyle(board: BoardDTO): React.CSSProperties {
  const { type, value } = board.background
  if (type === 'gradient') return { background: value }
  if (type === 'image')
    return { backgroundImage: `url(${value})`, backgroundSize: 'cover', backgroundPosition: 'center' }
  return { backgroundColor: value }
}

export default function BoardCard({ board }: BoardCardProps) {
  const memberCount = board.members.length

  return (
    <Link
      to={`/board/${board.id}`}
      className={cn(
        'group relative flex flex-col justify-between rounded-lg overflow-hidden',
        'h-28 p-3 transition-transform hover:scale-[1.02] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
      )}
      style={getBoardBgStyle(board)}
    >
      {/* Overlay léger pour améliorer la lisibilité du texte */}
      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors" />

      <span className="relative z-10 font-semibold text-white text-sm leading-snug line-clamp-2">
        {board.title}
      </span>

      <span className="relative z-10 text-white/80 text-xs">
        {memberCount} membre{memberCount > 1 ? 's' : ''}
      </span>
    </Link>
  )
}
