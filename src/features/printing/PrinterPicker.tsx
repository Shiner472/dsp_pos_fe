import { useEffect, useState } from 'react'
import { PRINTER_LINK_LABELS, isPrinterDown, printerBridge, type PrinterInfo } from '../../services/printer'
import { audit } from '../../stores/audit'
import { printTestPage } from '../../stores/print'
import { useTerminalStore } from '../../stores/terminal'
import { useUiStore } from '../../stores/ui'
import { Icon } from '../../components/Icon'

/** Chọn máy in vé và xem trạng thái kết nối (bản .exe) */
export function PrinterPicker() {
  const printerName = useTerminalStore((state) => state.printerName)
  const link = useUiStore((state) => state.printerLink)
  const [printers, setPrinters] = useState<PrinterInfo[]>([])

  useEffect(() => {
    void printerBridge()?.list().then(setPrinters)
  }, [])

  const missing = printerName && !printers.some((item) => item.name === printerName)
  return (
    <div>
      <select
        aria-label="Máy in vé"
        className="min-h-11 w-full rounded-xl border border-line bg-white px-3 text-[15px]"
        value={printerName ?? ''}
        onChange={(event) => {
          const value = event.target.value || null
          useTerminalStore.setState({ printerName: value })
          audit('Chọn máy in', value ?? 'Máy in mặc định')
        }}
      >
        <option value="">Máy in mặc định (hỏi khi in)</option>
        {missing && <option value={printerName}>{printerName}</option>}
        {printers.map((item) => (
          <option key={item.name} value={item.name}>
            {item.displayName || item.name}
          </option>
        ))}
      </select>
      {printerName && (
        <p
          className={`mt-2 text-[14px] font-bold ${link && isPrinterDown(link) ? 'text-danger' : 'text-brand'}`}
          aria-live="polite"
        >
          {link ? PRINTER_LINK_LABELS[link] : 'Đang kiểm tra...'}
        </p>
      )}
      <button type="button" onClick={printTestPage} className="btn btn-plain mt-2 w-full">
        <Icon name="printer" />
        In thử
      </button>
    </div>
  )
}
