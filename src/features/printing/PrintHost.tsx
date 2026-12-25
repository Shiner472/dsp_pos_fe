import { useEffect, useRef } from 'react'
import { useReactToPrint } from 'react-to-print'
import { usePrinterStatus } from '../../hooks/usePrinterStatus'
import { printSilently, printerBridge } from '../../services/printer'
import { setJobStatus, usePrintStore } from '../../stores/print'
import { useTerminalStore } from '../../stores/terminal'
import { PrintPages } from './PrintPages'

/** In lần lượt từng việc trong hàng chờ qua máy in đã chọn, hoặc hộp thoại in của trình duyệt */
export function PrintHost() {
  const { jobs, faulty } = usePrintStore()
  const paperWidth = useTerminalStore((state) => state.paperWidth)
  const printerName = useTerminalStore((state) => state.printerName)
  usePrinterStatus()
  const content = useRef<HTMLDivElement>(null)
  const active = useRef<string | null>(null)
  const job =
    jobs.find((item) => item.status === 'printing') ??
    (faulty ? undefined : jobs.find((item) => item.status === 'waiting'))
  const jobId = job?.id

  const finish = (status: 'sent' | 'error') => {
    const id = active.current
    active.current = null
    if (id) setJobStatus(id, status)
  }
  const print = useReactToPrint({
    contentRef: content,
    pageStyle: `@page { size: ${paperWidth}mm auto; margin: 0 } body { background: white; overflow: visible }`,
    // Bản .exe đã chọn máy in: gửi thẳng tới máy đó, không hiện hộp thoại
    print:
      printerName && printerBridge()
        ? (frame) => printSilently(printerName, frame, paperWidth)
        : undefined,
    onAfterPrint: () => finish('sent'),
    onPrintError: (_, error) => {
      console.error('Lỗi in', error)
      finish('error')
    },
  })

  useEffect(() => {
    // active giữ mã việc đang in nên mỗi việc chỉ gọi in một lần
    if (!jobId || active.current) return
    active.current = jobId
    setJobStatus(jobId, 'printing')
    print()
  }, [jobId, print])

  return (
    <div className="hidden">
      <div ref={content} style={{ width: `${paperWidth}mm` }} className="bg-white text-black">
        {job && <PrintPages job={job} />}
      </div>
    </div>
  )
}
