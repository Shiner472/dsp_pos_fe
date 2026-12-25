/* Máy in vé. Chỉ bản .exe có window.posPrinter (preload của vỏ Electron), bản web in qua hộp thoại của trình duyệt. */

/** ready: đang kết nối, error: hết giấy, kẹt giấy..., unknown: không đọc được */
export type PrinterLink = 'ready' | 'offline' | 'error' | 'unknown'

export interface PrinterInfo {
  name: string
  displayName: string
}

interface PrinterBridge {
  list: () => Promise<PrinterInfo[]>
  status: (name: string) => Promise<PrinterLink>
  print: (name: string, html: string, widthMm: number) => Promise<void>
}

declare global {
  interface Window {
    posPrinter?: PrinterBridge
  }
}

export const printerBridge = () => window.posPrinter

export const PRINTER_LINK_LABELS: Record<PrinterLink, string> = {
  ready: 'Đang kết nối',
  offline: 'Mất kết nối',
  error: 'Máy in đang lỗi (hết giấy, kẹt giấy, mở nắp)',
  unknown: 'Không đọc được trạng thái',
}

export const isPrinterDown = (link: PrinterLink) => link === 'offline' || link === 'error'

export async function printSilently(name: string, frame: HTMLIFrameElement, widthMm: number) {
  const bridge = printerBridge()
  const page = frame.contentDocument
  if (!bridge || !page) throw new Error('Không gửi được lệnh in')
  // Máy in đang rớt mà vẫn gửi thì lệnh nằm trong hàng đợi Windows, việc in bị tưởng là xong
  if (isPrinterDown(await bridge.status(name))) throw new Error('Máy in chưa sẵn sàng')
  await bridge.print(name, `<!doctype html>${page.documentElement.outerHTML}`, widthMm)
}
