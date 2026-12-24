import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Employee } from '../types'
import { renameLead, sessionJson } from './storage'

interface SessionState {
  employee: Employee | null
  /** Người đang chốt ca hộ; khi có giá trị thì chỉ vào được màn Chốt ca */
  forceCloser: Employee | null
  /** Trưởng ca đang vào can thiệp trên ca của thu ngân: ca và tiền vẫn của thu ngân */
  supervisor: Employee | null
  lock: { at: string; reason: string } | null
  /** Thông báo ca trước đã chốt, hiện ở màn đăng nhập */
  closedMessage: string | null
}

const initial: SessionState = {
  employee: null,
  forceCloser: null,
  supervisor: null,
  lock: null,
  closedMessage: null,
}

export const useSessionStore = create<SessionState>()(
  persist(() => initial, {
    name: 'dsp.session',
    storage: sessionJson(),
    version: 1,
    // Mã QL01 đổi thành TC01: người đang đăng nhập không bị kẹt ở ca của chính mình
    migrate: (saved) => {
      const state = saved as SessionState
      return {
        ...state,
        employee: state.employee && renameLead(state.employee),
        forceCloser: state.forceCloser && renameLead(state.forceCloser),
      }
    },
  }),
)

export const login = (employee: Employee) => useSessionStore.setState({ ...initial, employee })

export const logout = (closedMessage: string | null = null) =>
  useSessionStore.setState({ ...initial, closedMessage })

export const lockScreen = (reason: string) =>
  useSessionStore.setState({ supervisor: null, lock: { at: new Date().toISOString(), reason } })
