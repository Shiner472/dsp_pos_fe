import { useEffect } from 'react'
import { PRINTER_LINK_LABELS, isPrinterDown, printerBridge } from '../services/printer'
import { useTerminalStore } from '../stores/terminal'
import { toast, useUiStore } from '../stores/ui'

const POLL_MS = 8000

/** Hỏi Windows định kỳ xem máy in đã chọn còn kết nối không */
export function usePrinterStatus() {
  const name = useTerminalStore((state) => state.printerName)
  useEffect(() => {
    const bridge = printerBridge()
    useUiStore.setState({ printerLink: null })
    if (!bridge || !name) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    const check = async () => {
      const link = await bridge.status(name).catch(() => 'unknown' as const)
      if (stopped) return
      const before = useUiStore.getState().printerLink
      useUiStore.setState({ printerLink: link })
      if (isPrinterDown(link) && link !== before) toast(PRINTER_LINK_LABELS[link], 'error', name)
      timer = setTimeout(check, POLL_MS)
    }
    void check()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [name])
}
