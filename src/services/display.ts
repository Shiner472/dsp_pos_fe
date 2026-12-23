/* Kênh giữa màn nhân viên và màn khách: hai cửa sổ cùng trình duyệt trên một máy. */
import type { OrderLine, PaymentLine } from '../types'

/** Chỉ chứa thông tin được phép cho khách xem */
export interface DisplaySnapshot {
  phase: 'idle' | 'order' | 'payment' | 'done'
  counterName: string
  shiftOpen: boolean
  online: boolean
  lines: OrderLine[]
  qty: number
  total: number
  payments: Pick<PaymentLine, 'id' | 'method' | 'amount' | 'given' | 'status' | 'staticQr'>[]
  qr: { payload: string | null; amount: number; isStatic: boolean } | null
}

type Message =
  { type: 'snapshot'; data: DisplaySnapshot } | { type: 'alive' } | { type: 'bye' } | { type: 'close' }

/** Màn khách báo đã tải xong, màn nhân viên trả lời bằng lệnh phóng toàn màn hình */
const READY = 'dsp.display.ready'
const FULLSCREEN = 'dsp.display.fullscreen'

const STORAGE_KEY = 'dsp.display'
const channel = new BroadcastChannel('dsp.display')

export const emptySnapshot: DisplaySnapshot = {
  phase: 'idle',
  counterName: '',
  shiftOpen: false,
  online: true,
  lines: [],
  qty: 0,
  total: 0,
  payments: [],
  qr: null,
}

export function publishSnapshot(data: DisplaySnapshot) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Màn khách lỗi không được làm hỏng việc bán hàng
  }
  channel.postMessage({ type: 'snapshot', data } satisfies Message)
}

export function readSnapshot(): DisplaySnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as DisplaySnapshot) : emptySnapshot
  } catch {
    return emptySnapshot
  }
}

const listen = (handler: (message: Message) => void) => {
  const onMessage = (event: MessageEvent<Message>) => handler(event.data)
  channel.addEventListener('message', onMessage)
  return () => channel.removeEventListener('message', onMessage)
}

/** Màn khách: nhận dữ liệu và báo cho màn nhân viên biết mình đang chạy */
export function subscribeSnapshot(onSnapshot: (data: DisplaySnapshot) => void) {
  const stop = listen((message) => {
    if (message.type === 'snapshot') onSnapshot(message.data)
    // Chỉ đóng được cửa sổ do màn nhân viên mở ra
    else if (message.type === 'close') window.close()
  })
  const alive = () => channel.postMessage({ type: 'alive' } satisfies Message)
  const bye = () => channel.postMessage({ type: 'bye' } satisfies Message)
  alive()
  const timer = setInterval(alive, 3000)
  window.addEventListener('pagehide', bye)
  return () => {
    stop()
    clearInterval(timer)
    window.removeEventListener('pagehide', bye)
  }
}

/** Màn nhân viên: theo dõi màn khách còn mở hay không */
export function watchDisplay(onChange: (connected: boolean) => void) {
  let last = 0
  const stop = listen((message) => {
    if (message.type === 'alive') {
      last = Date.now()
      onChange(true)
    } else if (message.type === 'bye') {
      last = 0
      onChange(false)
    }
  })
  // Cửa sổ nền có thể bị trình duyệt giảm nhịp còn 1 phút một lần
  const timer = setInterval(() => last && Date.now() - last > 70_000 && onChange(false), 5000)
  return () => {
    stop()
    clearInterval(timer)
  }
}

/** Bỏ qua khi trình duyệt không cho: khách vẫn chạm vào màn để phóng to được */
export function enterFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {})
}

/** Màn khách: nhận lệnh phóng to từ màn nhân viên đã mở nó */
export function listenFullscreen() {
  const onMessage = (event: MessageEvent) => {
    if (event.origin === location.origin && event.data === FULLSCREEN) enterFullscreen()
  }
  window.addEventListener('message', onMessage)
  ;(window.opener as Window | null)?.postMessage(READY, location.origin)
  return () => window.removeEventListener('message', onMessage)
}

/* Window Management API (Chrome, Edge), chưa có sẵn trong kiểu DOM */
interface ScreenArea {
  availLeft: number
  availTop: number
  availWidth: number
  availHeight: number
}
type ScreenWindow = Window & {
  getScreenDetails?: () => Promise<{ screens: ScreenArea[]; currentScreen: ScreenArea }>
}

/** Màn hình còn lại, không phải màn đang bán vé. Lần đầu trình duyệt sẽ hỏi quyền. */
async function findSecondScreen() {
  try {
    const details = await (window as ScreenWindow).getScreenDetails?.()
    return details?.screens.find((screen) => screen !== details.currentScreen)
  } catch {
    return undefined
  }
}

let stopWaiting = () => {}

/**
 * Mở màn khách. Có màn hình thứ hai thì đặt sang đó và phóng toàn màn hình.
 * Chỉ có một màn thì không tự phóng to, tránh che mất màn bán vé.
 */
export async function openCustomerDisplay() {
  const target = await findSecondScreen()
  const place = target
    ? `left=${target.availLeft},top=${target.availTop},width=${target.availWidth},height=${target.availHeight}`
    : 'width=1024,height=768'

  stopWaiting()
  const popup = window.open('/customer', 'dsp-customer', `popup,${place}`)
  if (!popup || !target) return popup

  const onReady = (event: MessageEvent) => {
    if (event.source !== popup || event.data !== READY) return
    stopWaiting()
    // Chuyển quyền của cú bấm nút cho màn khách (Capability Delegation)
    popup.postMessage(FULLSCREEN, {
      targetOrigin: location.origin,
      delegate: 'fullscreen',
    } as WindowPostMessageOptions)
  }
  window.addEventListener('message', onReady)
  stopWaiting = () => window.removeEventListener('message', onReady)
  return popup
}

export const closeCustomerDisplay = () => channel.postMessage({ type: 'close' } satisfies Message)
