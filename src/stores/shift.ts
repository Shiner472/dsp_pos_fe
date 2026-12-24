import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { newId } from '../lib/id'
import type { ClosedShift, Shift, StaffRef } from '../types'
import { useOrderStore } from './orders'
import { localJson, renameLead } from './storage'

interface ShiftState {
  current: Shift | null
  closed: ClosedShift[]
}

export const useShiftStore = create<ShiftState>()(
  persist(() => ({ current: null, closed: [] }) as ShiftState, {
    name: 'dsp.shift',
    storage: localJson(),
    version: 1,
    migrate: (saved) => {
      const state = saved as ShiftState
      const { current } = state
      return { ...state, current: current && { ...current, cashier: renameLead(current.cashier) } }
    },
  }),
)

export function openShift(counterId: string, cashier: StaffRef, openingCash: number) {
  const current: Shift = {
    id: newId(),
    counterId,
    cashier: { code: cashier.code, name: cashier.name },
    openedAt: new Date().toISOString(),
    openingCash,
  }
  useShiftStore.setState({ current })
}

export function closeShift(result: Omit<ClosedShift, keyof Shift | 'closedAt'>) {
  const { current } = useShiftStore.getState()
  if (!current) return null
  const closed: ClosedShift = { ...current, ...result, closedAt: new Date().toISOString() }
  useShiftStore.setState((state) => ({ current: null, closed: [...state.closed, closed] }))
  useOrderStore.getState().enqueue('shift', closed.id)
  return closed
}
