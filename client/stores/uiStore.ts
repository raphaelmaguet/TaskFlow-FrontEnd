import { create } from 'zustand'

export type WsStatus = 'idle' | 'connected' | 'disconnected' | 'reconnecting'

export interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info' | 'warning'
}

export interface ModalState {
  type: string
  data?: unknown
}

interface UIState {
  wsStatus: WsStatus
  modal: ModalState | null
}

interface UIActions {
  setWsStatus: (status: WsStatus) => void
  openModal: (type: string, data?: unknown) => void
  closeModal: () => void
}

export const useUIStore = create<UIState & UIActions>((set) => ({
  wsStatus: 'idle',
  modal: null,

  setWsStatus: (wsStatus) => set({ wsStatus }),
  openModal: (type, data) => set({ modal: { type, data } }),
  closeModal: () => set({ modal: null }),
}))
