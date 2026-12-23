import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Employee } from '../types'
import { sessionJson } from './storage'

interface SessionState {
  employee: Employee | null
  /** Người đang chốt ca hộ; khi có giá trị thì chỉ vào được màn Chốt ca */
  forceCloser: Employee | null
  lock: { at: string; reason: string } | null
  /** Thông báo ca trước đã chốt, hiện ở màn đăng nhập */
  closedMessage: string | null
}

const initial: SessionState = {
  employee: null,
  forceCloser: null,
  lock: null,
  closedMessage: null,
}

export const useSessionStore = create<SessionState>()(
  persist(() => initial, { name: 'dsp.session', storage: sessionJson() }),
)

export const login = (employee: Employee) => useSessionStore.setState({ ...initial, employee })

export const logout = (closedMessage: string | null = null) =>
  useSessionStore.setState({ ...initial, closedMessage })

export const lockScreen = (reason: string) =>
  useSessionStore.setState({ lock: { at: new Date().toISOString(), reason } })
