/**
 * Agrège toutes les cartes de tous les boards de l'utilisateur.
 * - `cards`             : cartes AVEC deadline (triées par date croissante)
 * - `unscheduledCards`  : cartes SANS deadline (pour la sidebar calendrier)
 * - `boardsWithColumns` : données complètes des boards (pour le sélecteur "ajouter carte")
 * Utilise le cache react-query existant (même clé que useBoard).
 */
import { useQueries } from '@tanstack/react-query'
import { useBoards, boardKeys } from '@/hooks/useBoards'
import api from '@/lib/api'
import type { BoardWithColumnsDTO, CardDTO } from '@/types/api'

// ── Type ──────────────────────────────────────────────────────────────────────

export interface CalendarCard extends CardDTO {
  boardTitle: string
  boardBackground: { type: string; value: string }
  columnTitle: string
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useCalendarCards() {
  const { data: boards = [], isLoading: boardsLoading } = useBoards()

  const boardQueries = useQueries({
    queries: boards.map((board) => ({
      queryKey: boardKeys.detail(board.id),
      queryFn: async () => {
        const { data } = await api.get<BoardWithColumnsDTO>(`/api/boards/${board.id}`)
        return data
      },
      staleTime: 60 * 1000,
    })),
  })

  const isLoading = boardsLoading || boardQueries.some((q) => q.isLoading)

  const cards: CalendarCard[] = []
  const unscheduledCards: CalendarCard[] = []
  const boardsWithColumns: BoardWithColumnsDTO[] = []

  boardQueries.forEach((q) => {
    if (!q.data) return
    const board = q.data
    boardsWithColumns.push(board)
    for (const col of board.columns) {
      for (const card of col.cards) {
        if (card.isArchived) continue
        const enriched: CalendarCard = {
          ...card,
          boardTitle: board.title,
          boardBackground: board.background,
          columnTitle: col.title,
        }
        if (card.deadline) {
          cards.push(enriched)
        } else {
          unscheduledCards.push(enriched)
        }
      }
    }
  })

  // Tri par date croissante
  cards.sort((a, b) => a.deadline!.localeCompare(b.deadline!))

  return { cards, unscheduledCards, boardsWithColumns, isLoading }
}
