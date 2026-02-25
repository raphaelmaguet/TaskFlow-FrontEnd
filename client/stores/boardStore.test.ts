/**
 * Tests unitaires — stores/boardStore.ts
 * Vérifie toutes les actions Zustand : setBoard, cartes, colonnes, reset.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { useBoardStore } from '@/stores/boardStore'
import type { BoardWithColumnsDTO, CardDTO, ColumnDTO } from '@/types/api'

// ── Factories ─────────────────────────────────────────────────────────────────

function makeCard(overrides: Partial<CardDTO> = {}): CardDTO {
  return {
    id: 'card-1',
    boardId: 'board-1',
    columnId: 'col-1',
    title: 'Ma carte',
    description: '',
    position: 0,
    labels: [],
    assignees: [],
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }
}

function makeColumn(overrides: Partial<ColumnDTO & { cards?: CardDTO[] }> = {}) {
  return {
    id: 'col-1',
    boardId: 'board-1',
    title: 'Colonne 1',
    cardOrder: [],
    position: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    cards: [],
    ...overrides,
  }
}

function makeBoard(overrides: Partial<BoardWithColumnsDTO> = {}): BoardWithColumnsDTO {
  return {
    id: 'board-1',
    title: 'Board test',
    ownerId: 'user-1',
    members: [],
    background: { type: 'color', value: '#3b82f6' },
    columnOrder: ['col-1', 'col-2'],
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    columns: [
      makeColumn({ id: 'col-1', cardOrder: ['card-1'], cards: [makeCard()] }),
      makeColumn({ id: 'col-2', title: 'Colonne 2', position: 1, cards: [] }),
    ],
    ...overrides,
  }
}

// ── Reset entre chaque test ───────────────────────────────────────────────────

beforeEach(() => {
  useBoardStore.getState().reset()
})

// ── setBoard ──────────────────────────────────────────────────────────────────

describe('setBoard()', () => {
  it('charge le board et indexe colonnes + cartes', () => {
    const board = makeBoard()
    useBoardStore.getState().setBoard(board)
    const state = useBoardStore.getState()
    expect(state.activeBoardId).toBe('board-1')
    expect(state.board?.title).toBe('Board test')
    expect(state.columns['col-1'].title).toBe('Colonne 1')
    expect(state.cards['card-1'].title).toBe('Ma carte')
  })

  it('réinitialise correctement les indexes après un second setBoard', () => {
    useBoardStore.getState().setBoard(makeBoard())
    const board2 = makeBoard({ id: 'board-2', columns: [] })
    useBoardStore.getState().setBoard(board2)
    expect(useBoardStore.getState().activeBoardId).toBe('board-2')
    expect(Object.keys(useBoardStore.getState().cards)).toHaveLength(0)
  })
})

// ── addCard ───────────────────────────────────────────────────────────────────

describe('addCard()', () => {
  it('ajoute une nouvelle carte', () => {
    useBoardStore.getState().setBoard(makeBoard({ columns: [makeColumn()] }))
    const newCard = makeCard({ id: 'card-2', title: 'Nouvelle' })
    useBoardStore.getState().addCard(newCard)
    const state = useBoardStore.getState()
    expect(state.cards['card-2']).toBeDefined()
    expect(state.columns['col-1'].cardOrder).toContain('card-2')
  })

  it('est idempotent (double appel ignoré)', () => {
    useBoardStore.getState().setBoard(makeBoard({ columns: [makeColumn()] }))
    const card = makeCard({ id: 'card-new' })
    useBoardStore.getState().addCard(card)
    useBoardStore.getState().addCard(card) // 2e appel — doit être ignoré
    const orders = useBoardStore.getState().columns['col-1'].cardOrder
    expect(orders.filter((id) => id === 'card-new')).toHaveLength(1)
  })

  it('ignore si la colonne n\'existe pas', () => {
    useBoardStore.getState().setBoard(makeBoard({ columns: [makeColumn()] }))
    const orphan = makeCard({ id: 'orphan', columnId: 'inexistant' })
    useBoardStore.getState().addCard(orphan)
    expect(useBoardStore.getState().cards['orphan']).toBeUndefined()
  })
})

// ── updateCard ────────────────────────────────────────────────────────────────

describe('updateCard()', () => {
  it('met à jour les champs de la carte', () => {
    useBoardStore.getState().setBoard(makeBoard())
    useBoardStore.getState().updateCard('card-1', { title: 'Titre modifié' })
    expect(useBoardStore.getState().cards['card-1'].title).toBe('Titre modifié')
  })

  it('ne fait rien si la carte n\'existe pas', () => {
    useBoardStore.getState().setBoard(makeBoard())
    const before = useBoardStore.getState().cards
    useBoardStore.getState().updateCard('inexistant', { title: 'X' })
    expect(useBoardStore.getState().cards).toBe(before) // référence inchangée
  })
})

// ── deleteCard ────────────────────────────────────────────────────────────────

describe('deleteCard()', () => {
  it('supprime la carte du store et de la colonne', () => {
    useBoardStore.getState().setBoard(makeBoard())
    useBoardStore.getState().deleteCard('card-1', 'col-1')
    expect(useBoardStore.getState().cards['card-1']).toBeUndefined()
    expect(useBoardStore.getState().columns['col-1'].cardOrder).not.toContain('card-1')
  })
})

// ── moveCard ──────────────────────────────────────────────────────────────────

describe('moveCard()', () => {
  it('déplace une carte vers une autre colonne', () => {
    useBoardStore.getState().setBoard(makeBoard())
    useBoardStore.getState().moveCard({
      cardId: 'card-1',
      fromColumnId: 'col-1',
      toColumnId: 'col-2',
      newIndex: 0,
    })
    const state = useBoardStore.getState()
    expect(state.columns['col-1'].cardOrder).not.toContain('card-1')
    expect(state.columns['col-2'].cardOrder).toContain('card-1')
    expect(state.cards['card-1'].columnId).toBe('col-2')
  })

  it('réordonne dans la même colonne', () => {
    const col = makeColumn({
      cardOrder: ['c1', 'c2', 'c3'],
      cards: [
        makeCard({ id: 'c1', title: 'A' }),
        makeCard({ id: 'c2', title: 'B' }),
        makeCard({ id: 'c3', title: 'C' }),
      ],
    })
    useBoardStore.getState().setBoard(makeBoard({ columns: [col, makeColumn({ id: 'col-2' })] }))
    useBoardStore.getState().moveCard({ cardId: 'c1', fromColumnId: 'col-1', toColumnId: 'col-1', newIndex: 2 })
    expect(useBoardStore.getState().columns['col-1'].cardOrder).toEqual(['c2', 'c3', 'c1'])
  })
})

// ── addColumn ─────────────────────────────────────────────────────────────────

describe('addColumn()', () => {
  it('ajoute une nouvelle colonne', () => {
    useBoardStore.getState().setBoard(makeBoard())
    const newCol: ColumnDTO = { id: 'col-3', boardId: 'board-1', title: 'Backlog', position: 2, cardOrder: [], createdAt: '', updatedAt: '' }
    useBoardStore.getState().addColumn(newCol)
    expect(useBoardStore.getState().columns['col-3']).toBeDefined()
    expect(useBoardStore.getState().board?.columnOrder).toContain('col-3')
  })

  it('est idempotent', () => {
    useBoardStore.getState().setBoard(makeBoard())
    const col: ColumnDTO = { id: 'col-x', boardId: 'board-1', title: 'X', position: 3, cardOrder: [], createdAt: '', updatedAt: '' }
    useBoardStore.getState().addColumn(col)
    useBoardStore.getState().addColumn(col) // double appel
    const order = useBoardStore.getState().board?.columnOrder ?? []
    expect(order.filter((id) => id === 'col-x')).toHaveLength(1)
  })
})

// ── updateColumn ──────────────────────────────────────────────────────────────

describe('updateColumn()', () => {
  it('met à jour le titre de la colonne', () => {
    useBoardStore.getState().setBoard(makeBoard())
    useBoardStore.getState().updateColumn('col-1', { title: 'Nouveau nom' })
    expect(useBoardStore.getState().columns['col-1'].title).toBe('Nouveau nom')
  })
})

// ── deleteColumn ──────────────────────────────────────────────────────────────

describe('deleteColumn()', () => {
  it('supprime la colonne et ses cartes, retire du columnOrder', () => {
    useBoardStore.getState().setBoard(makeBoard())
    useBoardStore.getState().deleteColumn('col-1')
    const state = useBoardStore.getState()
    expect(state.columns['col-1']).toBeUndefined()
    expect(state.cards['card-1']).toBeUndefined()
    expect(state.board?.columnOrder).not.toContain('col-1')
  })
})

// ── reorderColumns ────────────────────────────────────────────────────────────

describe('reorderColumns()', () => {
  it('met à jour l\'ordre des colonnes dans board', () => {
    useBoardStore.getState().setBoard(makeBoard())
    useBoardStore.getState().reorderColumns(['col-2', 'col-1'])
    expect(useBoardStore.getState().board?.columnOrder).toEqual(['col-2', 'col-1'])
  })
})

// ── reset ─────────────────────────────────────────────────────────────────────

describe('reset()', () => {
  it('remet le store à l\'état initial', () => {
    useBoardStore.getState().setBoard(makeBoard())
    useBoardStore.getState().reset()
    const state = useBoardStore.getState()
    expect(state.activeBoardId).toBeNull()
    expect(state.board).toBeNull()
    expect(Object.keys(state.columns)).toHaveLength(0)
    expect(Object.keys(state.cards)).toHaveLength(0)
  })
})
