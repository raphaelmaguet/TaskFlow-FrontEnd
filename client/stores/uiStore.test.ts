/**
 * Tests unitaires — stores/uiStore.ts
 * Vérifie les transitions d'état du store UI (wsStatus, modal).
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { useUIStore } from '@/stores/uiStore'

// Reset l'état entre chaque test (singleton Zustand)
beforeEach(() => {
  useUIStore.setState({ wsStatus: 'idle', modal: null })
})

describe('useUIStore — wsStatus', () => {
  it('démarre en état idle', () => {
    expect(useUIStore.getState().wsStatus).toBe('idle')
  })

  it('passe à connected', () => {
    useUIStore.getState().setWsStatus('connected')
    expect(useUIStore.getState().wsStatus).toBe('connected')
  })

  it('passe à reconnecting', () => {
    useUIStore.getState().setWsStatus('reconnecting')
    expect(useUIStore.getState().wsStatus).toBe('reconnecting')
  })

  it('repassse à disconnected depuis connected', () => {
    useUIStore.getState().setWsStatus('connected')
    useUIStore.getState().setWsStatus('disconnected')
    expect(useUIStore.getState().wsStatus).toBe('disconnected')
  })
})

describe('useUIStore — modal', () => {
  it('démarre sans modal ouvert', () => {
    expect(useUIStore.getState().modal).toBeNull()
  })

  it('ouvre une modal avec type', () => {
    useUIStore.getState().openModal('create-board')
    expect(useUIStore.getState().modal?.type).toBe('create-board')
    expect(useUIStore.getState().modal?.data).toBeUndefined()
  })

  it('ouvre une modal avec type + data', () => {
    useUIStore.getState().openModal('edit-card', { cardId: 'c1' })
    expect(useUIStore.getState().modal?.type).toBe('edit-card')
    expect(useUIStore.getState().modal?.data).toEqual({ cardId: 'c1' })
  })

  it('ferme la modal', () => {
    useUIStore.getState().openModal('create-board')
    useUIStore.getState().closeModal()
    expect(useUIStore.getState().modal).toBeNull()
  })

  it('remplace la modal courante en appelant openModal une deuxième fois', () => {
    useUIStore.getState().openModal('first')
    useUIStore.getState().openModal('second', { x: 1 })
    expect(useUIStore.getState().modal?.type).toBe('second')
    expect(useUIStore.getState().modal?.data).toEqual({ x: 1 })
  })
})
