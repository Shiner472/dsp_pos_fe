import { Note } from '../../components/Note'
import { formatMoney } from '../../lib/money'
import { methodLabel } from '../../lib/payment'
import { useSellStore } from '../../stores/sell'
import type { PaymentLine } from '../../types'

const HOW = { cash: 'tiền mặt', qr: 'chuyển khoản', card: 'thẻ / ví' }

/** Bỏ tiền đã thu trước khi in bill: phải xác nhận đã trả khách, có ghi nhật ký */
export function RefundConfirm({
  lines,
  tickets,
  onConfirm,
  onKeepTickets,
  onCancel,
}: {
  lines: PaymentLine[]
  /** Vé bị bỏ theo, ví dụ "2 Vé cổng 50" */
  tickets?: string[]
  onConfirm: () => void
  /** Chỉ bỏ lần trả đang chọn, giữ vé */
  onKeepTickets?: () => void
  onCancel: () => void
}) {
  return (
    <Note tone="warn" className="mt-1.5">
      <b>Trả lại khách rồi mới xác nhận:</b>
      {lines.map((line) => (
        <div key={line.id} className="tabular-nums">
          {formatMoney(line.amount)} {HOW[line.method]}
          {line.method !== 'cash' && ` (hoàn qua ${methodLabel(line.method, line.staticQr)})`}
        </div>
      ))}
      {tickets && (
        <div className="mt-1">
          <b>Bỏ vé:</b> {tickets.join(', ')}
        </div>
      )}
      <div className="mt-1.5 flex gap-2">
        <button type="button" onClick={onCancel} className="btn btn-plain flex-1 px-2">
          Giữ lại
        </button>
        {onKeepTickets && (
          <button type="button" onClick={onKeepTickets} className="btn btn-plain flex-1 px-2">
            Chỉ xóa khoản thu
          </button>
        )}
        <button type="button" onClick={onConfirm} className="btn btn-brand flex-1 px-2">
          {tickets ? 'Đã trả, bỏ vé' : 'Đã trả khách'}
        </button>
      </div>
    </Note>
  )
}

/** Xóa một lần trả đã thu: nếu thuộc đợt đã đủ tiền thì bỏ cả đợt cùng vé của đợt */
export function LineRefund({ line, onClose }: { line: PaymentLine; onClose: () => void }) {
  const { items, payment, removeLine, removeBatch } = useSellStore()
  const batch = payment?.batches?.find((b) => b.id === line.batch)
  const tickets = items
    .filter((item) => batch?.tickets[item.productId])
    .map((item) => `${batch?.tickets[item.productId]} ${item.name}`)
  const removeOne = () => {
    removeLine(line.id)
    onClose()
  }
  if (!batch || !tickets.length) {
    return <RefundConfirm lines={[line]} onConfirm={removeOne} onCancel={onClose} />
  }
  return (
    <RefundConfirm
      lines={payment?.lines.filter((l) => l.batch === batch.id) ?? [line]}
      tickets={tickets}
      onConfirm={() => {
        removeBatch(batch.id)
        onClose()
      }}
      onKeepTickets={removeOne}
      onCancel={onClose}
    />
  )
}
