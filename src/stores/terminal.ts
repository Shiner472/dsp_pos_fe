import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localJson } from './storage'

export const MAX_PIN_FAILS = 5
const LOCK_MS = 15 * 60_000

interface Arrangement {
  categories: string[]
  products: string[]
}

interface TerminalState {
  counterId: string | null
  touchKeyboard: boolean
  telex: boolean
  paperWidth: 80 | 58
  categoryRailOpen: boolean
  /** Máy in vé đã chọn (bản .exe), null: in qua hộp thoại */
  printerName: string | null
  /** Vị trí thẻ vé và loại vé, lưu theo quầy */
  arrangements: Record<string, Arrangement>
  pinFails: number
  loginLockedUntil: number | null
  /** Trả về true nếu máy vừa bị khóa đăng nhập */
  recordPinFail: () => boolean
  resetPinFails: () => void
  arrange: (counterId: string, value: Arrangement | null) => void
}

export const useTerminalStore = create<TerminalState>()(
  persist(
    (set, get) => ({
      counterId: null,
      touchKeyboard: true,
      telex: true,
      paperWidth: 80,
      categoryRailOpen: false,
      printerName: null,
      arrangements: {},
      pinFails: 0,
      loginLockedUntil: null,
      recordPinFail: () => {
        const pinFails = get().pinFails + 1
        const locked = pinFails >= MAX_PIN_FAILS
        set({ pinFails, loginLockedUntil: locked ? Date.now() + LOCK_MS : null })
        return locked
      },
      resetPinFails: () => set({ pinFails: 0, loginLockedUntil: null }),
      arrange: (counterId, value) =>
        set((state) => {
          const arrangements = { ...state.arrangements }
          if (value) arrangements[counterId] = value
          else delete arrangements[counterId]
          return { arrangements }
        }),
    }),
    { name: 'dsp.terminal', storage: localJson() },
  ),
)
