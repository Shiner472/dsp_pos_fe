import { useEffect } from 'react'
import { cartQty, cartTotal } from '../lib/payment'
import { getCounter } from '../services/catalog'
import { publishSnapshot, watchDisplay, type DisplaySnapshot } from '../services/display'
import { qrPayload } from '../services/payment'
import { watchNetwork } from '../services/network'
import { flushQueue } from '../services/sync'
import { useOrderStore } from '../stores/orders'
import { transferContent } from '../lib/transferContent'
import { lockScreen, useSessionStore } from '../stores/session'
import { useSellStore } from '../stores/sell'
import { useShiftStore } from '../stores/shift'
import { useTerminalStore } from '../stores/terminal'
import { toast, useUiStore } from '../stores/ui'

const IDLE_MS = 5 * 60_000

function snapshot(): DisplaySnapshot {
  const { items, payment } = useSellStore.getState()
  const shiftOpen = !!useShiftStore.getState().current
  const wait = payment?.lines.find((line) => line.method === 'qr' && line.status === 'WAIT')
  const total = cartTotal(items)
  return {
    phase: payment?.orderId ? 'done' : payment ? 'payment' : items.length ? 'order' : 'idle',
    counterName: getCounter(useTerminalStore.getState().counterId)?.name ?? '',
    shiftOpen,
    online: useUiStore.getState().online,
    lines: items.map(({ productId, name, price, listPrice, qty }) => ({
      productId,
      name,
      price,
      listPrice,
      qty,
    })),
    qty: cartQty(items),
    total,
    payments: (payment?.lines ?? []).map(({ id, method, amount, given, status, staticQr }) => ({
      id,
      method,
      amount,
      given,
      status,
      staticQr,
    })),
    qr:
      payment && wait
        ? {
            payload: qrPayload(wait.amount, transferContent(payment.id, wait.id), wait.staticQr),
            amount: wait.amount,
            isStatic: wait.staticQr,
          }
        : null,
  }
}

/** Việc chạy nền của màn nhân viên: mạng, đồng bộ, màn khách, tự khóa */
export function useBackground() {
  useEffect(() => {
    // Trang bị tải lại đúng lúc vừa thu đủ tiền mà chưa kịp ghi đơn
    useSellStore.getState().finalize()

    const syncTimer = setInterval(() => void flushQueue(), 60_000)
    let queued = useOrderStore.getState().queue.length
    const stopQueue = useOrderStore.subscribe(({ queue }) => {
      if (queue.length > queued) void flushQueue()
      queued = queue.length
    })

    const publish = () => publishSnapshot(snapshot())
    publish()
    const stopSell = useSellStore.subscribe(publish)
    const stopShift = useShiftStore.subscribe(publish)
    const stopNetwork = watchNetwork((online) => {
      if (useUiStore.getState().online === online) return
      useUiStore.setState({ online })
      // Khi mất mạng đã có banner
      if (online) toast('Đã có mạng trở lại')
      publish()
      void flushQueue()
    })
    void flushQueue()
    const stopDisplay = watchDisplay((customerDisplay) => {
      if (useUiStore.getState().customerDisplay !== customerDisplay) {
        useUiStore.setState({ customerDisplay })
      }
    })

    let lastAction = Date.now()
    const touch = () => (lastAction = Date.now())
    document.addEventListener('pointerdown', touch, true)
    document.addEventListener('keydown', touch, true)
    const idleTimer = setInterval(() => {
      const { employee, lock } = useSessionStore.getState()
      const shift = useShiftStore.getState().current
      if (!employee || lock || !shift || Date.now() - lastAction < IDLE_MS) return
      lockScreen('Tự khóa sau 5 phút không thao tác')
    }, 5000)

    return () => {
      document.removeEventListener('pointerdown', touch, true)
      document.removeEventListener('keydown', touch, true)
      clearInterval(syncTimer)
      clearInterval(idleTimer)
      stopQueue()
      stopSell()
      stopShift()
      stopNetwork()
      stopDisplay()
    }
  }, [])
}
