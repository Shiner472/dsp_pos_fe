import { create } from 'zustand'

export type ToastTone = 'info' | 'error'

export interface PaidNotice {
  amount: number
  /** false: nhân viên tự xác nhận, khoản này chờ đối soát */
  byBank: boolean
  /** Mã đơn khi đã thu đủ */
  orderId: string | null
  at: string
}

interface UiState {
  toasts: { id: number; text: string; tone: ToastTone; detail?: string }[]
  online: boolean
  /** Thẻ báo vừa thu được tiền VietQR */
  paidNotice: PaidNotice | null
  customerDisplay: boolean
}

export const useUiStore = create<UiState>()(() => ({
  toasts: [],
  paidNotice: null,
  online: navigator.onLine,
  customerDisplay: false,
}))

let nextId = 1

export const dismissPaidNotice = () => useUiStore.setState({ paidNotice: null })

let paidTimer: ReturnType<typeof setTimeout>
export function showPaidNotice(paidNotice: PaidNotice) {
  clearTimeout(paidTimer)
  useUiStore.setState({ paidNotice })
  paidTimer = setTimeout(dismissPaidNotice, 6000)
}

export const dismissToast = (id: number) =>
  useUiStore.setState((s) => ({ toasts: s.toasts.filter((item) => item.id !== id) }))

export function toast(text: string, tone: ToastTone = 'info', detail?: string) {
  const id = nextId++
  useUiStore.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone, detail }] }))
  setTimeout(() => dismissToast(id), tone === 'error' ? 8000 : 3500)
}
