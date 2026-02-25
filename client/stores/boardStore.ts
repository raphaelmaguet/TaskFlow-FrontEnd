import { create } from 'zustand'
import type {
  BoardWithColumnsDTO,
  ColumnDTO,
  ColumnWithCardsDTO,
  CardDTO,
} from '@/types/api'

interface MoveCardPayload {
  cardId: string
  fromColumnId: string
  toColumnId: string
  newIndex: number
}

interface BoardState {
  activeBoardId: string | null
  board: BoardWithColumnsDTO | null
  columns: Record<string, ColumnWithCardsDTO>
  cards: Record<string, CardDTO>
}

interface BoardActions {
  setBoard: (board: BoardWithColumnsDTO) => void

  // Cards
  addCard: (card: CardDTO) => void
  updateCard: (cardId: string, changes: Partial<CardDTO>) => void
  deleteCard: (cardId: string, columnId: string) => void
  moveCard: (payload: MoveCardPayload) => void

  // Columns
  addColumn: (column: ColumnDTO) => void
  updateColumn: (columnId: string, changes: Partial<ColumnDTO>) => void
  deleteColumn: (columnId: string) => void
  reorderColumns: (newColumnOrder: string[]) => void

  reset: () => void
}

const initialState: BoardState = {
  activeBoardId: null,
  board: null,
  columns: {},
  cards: {},
}

export const useBoardStore = create<BoardState & BoardActions>((set) => ({
  ...initialState,

  setBoard: (board) => {
    const columns: Record<string, ColumnWithCardsDTO> = {}
    const cards: Record<string, CardDTO> = {}

    for (const col of board.columns) {
      columns[col.id] = col
      for (const card of col.cards) {
        cards[card.id] = card
      }
    }

    set({ activeBoardId: board.id, board, columns, cards })
  },

  // ── Cards ──────────────────────────────────────────────────────────────────

  addCard: (card) =>
    set((state) => {
      // Idempotent : ignorer si la carte existe déjà (double appel optimiste + WS)
      if (state.cards[card.id]) return state
      const col = state.columns[card.columnId]
      if (!col) return state
      return {
        cards: { ...state.cards, [card.id]: card },
        columns: {
          ...state.columns,
          [card.columnId]: {
            ...col,
            cardOrder: [...col.cardOrder, card.id],
            cards: [...col.cards, card],
          },
        },
      }
    }),

  updateCard: (cardId, changes) =>
    set((state) => {
      const card = state.cards[cardId]
      if (!card) return state
      const updated = { ...card, ...changes }
      const col = state.columns[card.columnId]
      return {
        cards: { ...state.cards, [cardId]: updated },
        columns: col
          ? {
              ...state.columns,
              [card.columnId]: {
                ...col,
                cards: col.cards.map((c) => (c.id === cardId ? updated : c)),
              },
            }
          : state.columns,
      }
    }),

  deleteCard: (cardId, columnId) =>
    set((state) => {
      const col = state.columns[columnId]
      const newCards = { ...state.cards }
      delete newCards[cardId]
      return {
        cards: newCards,
        columns: col
          ? {
              ...state.columns,
              [columnId]: {
                ...col,
                cardOrder: col.cardOrder.filter((id) => id !== cardId),
                cards: col.cards.filter((c) => c.id !== cardId),
              },
            }
          : state.columns,
      }
    }),

  moveCard: ({ cardId, fromColumnId, toColumnId, newIndex }) =>
    set((state) => {
      const card = state.cards[cardId]
      const fromCol = state.columns[fromColumnId]
      const toCol = state.columns[toColumnId]
      if (!card || !fromCol || !toCol) return state

      const updatedCard = { ...card, columnId: toColumnId }

      // Remove from source
      const newFromCardOrder = fromCol.cardOrder.filter((id) => id !== cardId)
      const newFromCards = fromCol.cards.filter((c) => c.id !== cardId)

      // Insert into destination
      const newToCardOrder = [...toCol.cardOrder.filter((id) => id !== cardId)]
      newToCardOrder.splice(newIndex, 0, cardId)
      const newToCards = toCol.cards.filter((c) => c.id !== cardId)
      newToCards.splice(newIndex, 0, updatedCard)

      const sameColumn = fromColumnId === toColumnId

      return {
        cards: { ...state.cards, [cardId]: updatedCard },
        columns: {
          ...state.columns,
          [fromColumnId]: sameColumn
            ? {
                ...fromCol,
                cardOrder: newToCardOrder,
                cards: newToCards,
              }
            : { ...fromCol, cardOrder: newFromCardOrder, cards: newFromCards },
          ...(sameColumn
            ? {}
            : {
                [toColumnId]: {
                  ...toCol,
                  cardOrder: newToCardOrder,
                  cards: newToCards,
                },
              }),
        },
      }
    }),

  // ── Columns ────────────────────────────────────────────────────────────────

  addColumn: (column) =>
    set((state) => {
      // Idempotent : ignorer si la colonne existe déjà (double appel optimiste + WS)
      if (state.columns[column.id]) return state
      return {
        columns: {
          ...state.columns,
          [column.id]: { ...column, cards: [] },
        },
        board: state.board
          ? {
              ...state.board,
              columnOrder: [...state.board.columnOrder, column.id],
            }
          : state.board,
      }
    }),

  updateColumn: (columnId, changes) =>
    set((state) => {
      const col = state.columns[columnId]
      if (!col) return state
      return {
        columns: { ...state.columns, [columnId]: { ...col, ...changes } },
      }
    }),

  deleteColumn: (columnId) =>
    set((state) => {
      const col = state.columns[columnId]
      if (!col) return state

      // Remove all cards in this column
      const newCards = { ...state.cards }
      col.cards.forEach((c) => delete newCards[c.id])

      const newColumns = { ...state.columns }
      delete newColumns[columnId]

      return {
        cards: newCards,
        columns: newColumns,
        board: state.board
          ? {
              ...state.board,
              columnOrder: state.board.columnOrder.filter((id) => id !== columnId),
            }
          : state.board,
      }
    }),

  reorderColumns: (newColumnOrder) =>
    set((state) => ({
      board: state.board ? { ...state.board, columnOrder: newColumnOrder } : state.board,
    })),

  reset: () => set(initialState),
}))
