import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '../../components/Dialog'
import { Note } from '../../components/Note'
import { PinDialog } from '../../components/PinDialog'
import { ReasonPicker } from '../../components/ReasonPicker'
import { formatMoney } from '../../lib/money'
import { methodLabel } from '../../lib/payment'
import { allocateRefund } from '../../lib/refund'
import { audit } from '../../stores/audit'
import { useOrderStore } from '../../stores/orders'
import { enqueuePrint } from '../../stores/print'
import { useSellStore } from '../../stores/sell'
import { useSessionStore } from '../../stores/session'
import { useShiftStore } from '../../stores/shift'
import { toast } from '../../stores/ui'
import type { Employee, Order } from '../../types'

export type TicketAction = 'refund' | 'exchange' | 'reprint'

const TITLES: Record<TicketAction, string> = {
  refund: 'Hoàn vé',
  exchange: 'Đổi vé',
  reprint: 'In lại vé',
}
const REASONS: Record<TicketAction, string[]> = {
  refund: ['Khách đổi ý', 'Bán nhầm loại vé', 'Thanh toán lỗi', 'Khác'],
  exchange: [],
  reprint: ['Vé in mờ / lỗi', 'Kẹt giấy', 'Khách làm hỏng vé', 'Khác'],
}

interface TicketActionDialogProps {
  action: TicketAction
  order: Order
  /** Mã vé không dùng được nữa kèm lý do */
  blocked: Map<string, string>
  onClose: () => void
  onDone: () => void
}

export function TicketActionDialog({
  action,
  order,
  blocked,
  onClose,
  onDone,
}: TicketActionDialogProps) {
  const navigate = useNavigate()
  const { orders, reprints, recordRefund, countReprints } = useOrderStore()
  const employee = useSessionStore((state) => state.employee)
  const shift = useShiftStore((state) => state.current)
  const selling = useSellStore((state) => state.items.length > 0 || !!state.payment)
  const [selected, setSelected] = useState<string[]>([])
  const [reason, setReason] = useState('')
  const [approving, setApproving] = useState(false)

  const available = order.tickets.filter((ticket) => !blocked.has(ticket.code))
  const tickets = available.filter((ticket) => selected.includes(ticket.code))
  const amount = tickets.reduce((sum, ticket) => sum + ticket.price, 0)
  const needsPin = action !== 'reprint' || tickets.some((ticket) => reprints[ticket.code] > 0)
  const busy = action === 'exchange' && selling
  const ready =
    tickets.length > 0 && (reason !== '' || REASONS[action].length === 0) && !busy && shift && employee
  const parts = allocateRefund(order, orders, amount).filter((tender) => tender.amount > 0)
  const breakdown = parts
    .map((tender) => `${methodLabel(tender.method, tender.staticQr)} ${formatMoney(tender.amount)}`)
    .join(', ')

  const toggle = (code: string) =>
    setSelected(
      selected.includes(code) ? selected.filter((item) => item !== code) : [...selected, code],
    )

  const run = (approver: Employee | null) => {
    if (!shift || !employee) return
    const codes = tickets.map((ticket) => ticket.code)
    if (action === 'reprint') {
      countReprints(codes)
      audit('In lại vé', `Đơn ${order.id} · ${codes.join(', ')}`, { reason, approver })
      enqueuePrint({
        kind: 'reprint',
        label: `In lại ${codes.length} vé, đơn ${order.id}`,
        refId: order.id,
        ticketCodes: codes,
      })
      toast(`Đã gửi in lại ${codes.length} vé`)
    } else if (approver && action === 'refund') {
      const refund = recordRefund({ order, tickets, reason, approver, shift, cashier: employee })
      audit('Hoàn vé', `Đơn ${order.id} · ${codes.length} vé · ${formatMoney(amount)}`, {
        reason,
        approver,
      })
      enqueuePrint({ kind: 'order', label: `Bill hoàn ${refund.id}`, refId: refund.id })
      toast(`Đã hoàn ${codes.length} vé, trả khách ${breakdown}`)
    } else if (approver) {
      useSellStore.getState().startExchange({
        parentId: order.id,
        tickets,
        amount,
        approver: { code: approver.code, name: approver.name },
      })
      audit('Duyệt đổi vé', `Đơn ${order.id} · ${codes.length} vé · ${formatMoney(amount)}`, {
        approver,
      })
      navigate('/sell')
    }
    onDone()
  }

  if (approving) {
    return (
      <PinDialog
        title={`Duyệt ${TITLES[action].toLowerCase()}`}
        permission="pos.approve"
        info={
          <>
            Đơn {order.id}, {tickets.length} vé
            {action !== 'reprint' && `, ${formatMoney(amount)}`}.{reason && ` Lý do: ${reason}`}
          </>
        }
        onClose={() => setApproving(false)}
        onApproved={run}
      />
    )
  }
  return (
    <Dialog
      title={TITLES[action]}
      subtitle={`Đơn ${order.id}`}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-plain flex-1">
            Quay lại
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => (needsPin ? setApproving(true) : run(null))}
            className="btn btn-primary flex-2"
          >
            {needsPin ? 'Tiếp tục, nhập PIN' : `In lại ${tickets.length} vé`}
          </button>
        </>
      }
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[14px] text-muted">
          Đã chọn {tickets.length}/{available.length} vé
        </span>
        <button
          type="button"
          onClick={() =>
            setSelected(
              tickets.length === available.length ? [] : available.map((ticket) => ticket.code),
            )
          }
          className="btn btn-plain"
        >
          {tickets.length === available.length ? 'Bỏ chọn' : 'Chọn tất cả'}
        </button>
      </div>
      <div className="max-h-[260px] overflow-y-auto rounded-xl border border-line">
        {order.tickets.map((ticket) => (
          <label
            key={ticket.code}
            className={`flex min-h-13 items-center gap-3 border-b border-line px-3 py-1.5 last:border-0 ${
              blocked.has(ticket.code) ? 'opacity-50' : 'cursor-pointer'
            }`}
          >
            <input
              type="checkbox"
              disabled={blocked.has(ticket.code)}
              checked={selected.includes(ticket.code)}
              onChange={() => toggle(ticket.code)}
              className="size-6 accent-brand"
            />
            <span className="min-w-0 flex-1 text-[14px]">
              <b>{ticket.name}</b>
              <span className="block text-[13px] text-muted tabular-nums">
                {ticket.code}
                {blocked.has(ticket.code) && `, ${blocked.get(ticket.code)?.toLowerCase()}`}
                {reprints[ticket.code] > 0 && `, đã in lại ${reprints[ticket.code]} lần`}
              </span>
            </span>
            <b className="tabular-nums">{formatMoney(ticket.price)}</b>
          </label>
        ))}
      </div>
      {REASONS[action].length > 0 && (
        <ReasonPicker options={REASONS[action]} value={reason} onChange={setReason} />
      )}
      {action === 'refund' && amount > 0 && (
        <Note tone="warn" className="mt-3">
          Trả khách <b>{formatMoney(amount)}</b> theo hình thức đã thu: {breakdown}.
          {parts.some((tender) => tender.method !== 'cash') &&
            ' Phần không phải tiền mặt cần hoàn trên máy cà thẻ hoặc ngân hàng.'}
        </Note>
      )}
      {action === 'exchange' && (
        <Note tone={busy ? 'error' : 'info'} className="mt-3">
          {busy
            ? 'Màn Bán vé đang có đơn chưa xong. Hoàn tất hoặc hủy đơn đó trước khi đổi vé.'
            : `Sau khi duyệt, chọn vé mới ở màn Bán vé. Vé cũ (${formatMoney(amount)}) chỉ bị hoàn khi khách trả đủ tiền vé mới.`}
        </Note>
      )}
      {action === 'reprint' && needsPin && tickets.length > 0 && (
        <Note tone="warn" className="mt-3">
          Có vé đã in lại trước đó nên cần người duyệt.
        </Note>
      )}
    </Dialog>
  )
}
