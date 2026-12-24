import { useState, type ReactNode } from 'react'
import { Icon } from '../../components/Icon'
import { Note } from '../../components/Note'
import { formatMoney } from '../../lib/money'
import {
  allocatedAmount,
  cartQty,
  cartTotal,
  changeOf,
  isFullyPaid,
  MAX_PAYMENT_LINES,
  methodLabel,
  paidAmount,
} from '../../lib/payment'
import { audit } from '../../stores/audit'
import { enqueuePrint, setPrinterFaulty, usePrintStore } from '../../stores/print'
import { hasPaidLine, useSellStore } from '../../stores/sell'
import { toast } from '../../stores/ui'
import type { PaymentLine } from '../../types'
import { PaymentRow } from './PaymentRow'
import { LineRefund, RefundConfirm } from './RefundConfirm'

const HEADINGS = ['#', 'Số tiền', 'Hình thức', 'Khách đưa', 'Thối', 'Xác nhận', 'X']

export function PaymentPanel() {
  const { items, payment, exchange, pay, cancelOrder, confirmRefund } = useSellStore()
  const partlyPaid = useSellStore(hasPaidLine)
  const { faulty, faultAccepted } = usePrintStore()
  const [askPrinter, setAskPrinter] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const total = cartTotal(items)
  const qty = cartQty(items)
  const lines = payment?.lines ?? []
  const allocated = allocatedAmount(lines)
  const paid = paidAmount(lines)
  const full = lines.length >= MAX_PAYMENT_LINES
  const excess = paid - total
  const paidLines = lines.filter((line) => line.status === 'OK')
  // Phần dư lớn hơn tiền mặt đã thu thì phải xóa dòng VietQR, thẻ để hoàn đúng đường
  const cashPaid = paidAmount(lines.filter((line) => line.method === 'cash'))
  const cashRefundable = excess > 0 && excess <= cashPaid
  const ready = !!payment && isFullyPaid(lines, total)
  const canPay = total > 0 && (!payment || (allocated < total && !full))

  const startPay = () => {
    if (faulty && !faultAccepted) setAskPrinter(true)
    else pay()
  }
  const cancelNow = () => {
    if (exchange) {
      audit('Hủy đơn đổi vé', `Đơn gốc ${exchange.parentId}, không vé nào bị hoàn`)
      toast('Đã hủy đổi vé, không vé nào bị hoàn')
    }
    setCancelling(false)
    cancelOrder()
  }
  const cancel = () => (partlyPaid ? setCancelling(true) : cancelNow())
  const cancelConfirm = cancelling && partlyPaid && (
    <RefundConfirm lines={paidLines} onConfirm={cancelNow} onCancel={() => setCancelling(false)} />
  )

  return (
    <div className="flex max-h-[80%] shrink-0 flex-col border-t border-line px-3 pt-2 pb-2.5">
      {exchange && !payment?.orderId && (
        <Note className="mb-2 flex items-center gap-2 py-1.5!">
          <span className="flex-1 text-[13px]">
            <b>Đổi vé của đơn {exchange.parentId}.</b> Trả lại {exchange.tickets.length} vé,{' '}
            {formatMoney(exchange.amount)}.
          </span>
          <button type="button" onClick={cancel} className="btn btn-plain px-3">
            Hủy đổi vé
          </button>
        </Note>
      )}
      {paid === 0 && (
        <SumRow label={`Tạm tính (${qty} vé)`}>
          <span className="tabular-nums">{formatMoney(total)}</span>
        </SumRow>
      )}
      <div className="mt-1 flex items-end justify-between">
        <b className="text-[13px] text-muted">
          {paid > 0 ? `TỔNG TIỀN MỚI (${qty} vé)` : 'TỔNG THANH TOÁN'}
        </b>
        <span className="text-[32px] leading-none font-extrabold text-brand tabular-nums">
          {formatMoney(total)}
        </span>
      </div>
      {payment && (
        <div className="mt-1.5">
          <SumRow label={paid > 0 ? `Đã thu trước đó${paidDetail(lines)}` : 'Đã trả'}>
            <b className="text-[16px] text-brand tabular-nums">{formatMoney(paid)}</b>
          </SumRow>
          <SumRow
            label={
              excess > 0 ? (
                <b className="text-danger">Cần trả lại khách</b>
              ) : paid > 0 ? (
                <b className="text-amber-800">Cần thu thêm</b>
              ) : (
                'Còn lại'
              )
            }
          >
            <b
              className={`text-[20px] leading-tight tabular-nums ${excess > 0 ? 'text-danger' : 'text-amber-700'}`}
            >
              {formatMoney(Math.abs(total - paid))}
            </b>
          </SumRow>
        </div>
      )}

      {ready ? (
        <Completed lines={lines} qty={qty} onCancel={cancel} cancelConfirm={cancelConfirm} />
      ) : (
        <>
          {payment && (
            <div
              role="table"
              aria-label="Các dòng thanh toán"
              className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-300"
            >
              <div
                role="row"
                className="payment-columns shrink-0 bg-brand-soft py-1.5 text-center text-[11px] font-extrabold whitespace-nowrap text-emerald-800 uppercase"
              >
                {HEADINGS.map((heading) => (
                  <span key={heading} role="columnheader">
                    {heading}
                  </span>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                {lines.map((line, index) => (
                  <PaymentRow key={line.id} line={line} index={index} />
                ))}
              </div>
              <p
                className={`shrink-0 border-t border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[12px] ${
                  allocated > total ? 'font-bold text-danger' : 'text-muted'
                }`}
              >
                {excess > 0
                  ? cashRefundable
                    ? `Đơn mới thấp hơn số đã thu, trả lại khách ${formatMoney(excess)}.`
                    : `Dư ${formatMoney(excess)}: xóa dòng VietQR hoặc thẻ để hoàn lại rồi thu lại.`
                  : allocated > total
                  ? `Các dòng vượt tổng đơn ${formatMoney(allocated - total)}, sửa lại số tiền.`
                  : allocated < total
                    ? full
                      ? `Tối đa ${MAX_PAYMENT_LINES} dòng mỗi đơn, còn ${formatMoney(total - allocated)} chưa chia.`
                      : `Còn ${formatMoney(total - allocated)} chưa chia, bấm THANH TOÁN để thêm dòng.`
                    : 'Đã chia đủ số tiền, xác nhận từng dòng.'}
              </p>
            </div>
          )}
          {askPrinter ? (
            <Note tone="error" className="mt-2">
              <b>Máy in đang báo hỏng.</b> Nếu vẫn bán, vé vào hàng chờ In bù.
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPrinterFaulty(false)
                    setAskPrinter(false)
                  }}
                  className="btn btn-plain flex-1 px-2"
                >
                  Đã sửa máy in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    usePrintStore.setState({ faultAccepted: true })
                    setAskPrinter(false)
                    pay()
                  }}
                  className="btn btn-primary flex-1 px-2"
                >
                  Vẫn thanh toán
                </button>
              </div>
            </Note>
          ) : excess > 0 ? null : (
            <button
              type="button"
              disabled={!canPay}
              onClick={startPay}
              className={`btn btn-primary mt-2 w-full shrink-0 ${payment ? 'h-12' : 'h-15 text-[20px]'}`}
            >
              <Icon name="cash" className="size-6" />
              {payment ? 'THANH TOÁN · THÊM DÒNG' : 'THANH TOÁN'}
            </button>
          )}
          {cashRefundable && (
            <button
              type="button"
              onClick={confirmRefund}
              className="btn btn-brand mt-1.5 h-12 w-full shrink-0"
            >
              Đã trả lại khách {formatMoney(excess)}
            </button>
          )}
          {cancelConfirm || (
            <button
              type="button"
              disabled={!items.length && !exchange && !partlyPaid}
              onClick={cancel}
              className="btn btn-danger mt-1.5 w-full shrink-0"
            >
              Hủy đơn
            </button>
          )}
        </>
      )}
    </div>
  )
}

/** " (Tiền mặt)" hoặc tách từng hình thức khi thu bằng nhiều cách */
function paidDetail(lines: PaymentLine[]) {
  const sums = new Map<string, number>()
  for (const line of lines) {
    if (line.status !== 'OK') continue
    const label = line.method === 'qr' ? 'Chuyển khoản' : methodLabel(line.method)
    sums.set(label, (sums.get(label) ?? 0) + line.amount)
  }
  const parts = [...sums]
  return parts.length > 1
    ? ` (${parts.map(([label, sum]) => `${label} ${formatMoney(sum)}`).join(', ')})`
    : ` (${parts[0]?.[0] ?? ''})`
}

function Completed({
  lines,
  qty,
  onCancel,
  cancelConfirm,
}: {
  lines: PaymentLine[]
  qty: number
  onCancel: () => void
  cancelConfirm: ReactNode
}) {
  const faulty = usePrintStore((state) => state.faulty)
  const { reset, exchange, finalize } = useSellStore()
  const [removing, setRemoving] = useState<PaymentLine | null>(null)
  const change = lines.reduce((sum, line) => sum + changeOf(line), 0)
  const finish = () => {
    finalize()
    const orderId = useSellStore.getState().payment?.orderId
    if (!orderId) return
    enqueuePrint({ kind: 'order', label: `Bill ${orderId} và ${qty} vé`, refId: orderId })
    if (faulty) toast('Máy in đang hỏng, vé đã vào hàng chờ In bù', 'error')
    reset()
  }
  return (
    <div className="mt-2 min-h-0 overflow-y-auto">
      <Note tone="ok">
        <div className="text-[17px] font-extrabold">Đã thu đủ</div>
        {lines.map((line) => (
          <div key={line.id} className="flex items-center gap-2 text-[14px]">
            <span className="flex-1">
              {methodLabel(line.method, line.staticQr)}
              {line.pendingReconcile && ' (chờ đối soát)'}
            </span>
            <b className="tabular-nums">{formatMoney(line.amount)}</b>
            <button
              type="button"
              onClick={() => setRemoving(line)}
              aria-label={`Xóa khoản ${methodLabel(line.method, line.staticQr)} ${formatMoney(line.amount)}`}
              className="flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-500"
            >
              <Icon name="close" className="size-4" />
            </button>
          </div>
        ))}
        {change > 0 && (
          <div className="mt-1 flex justify-between text-[17px] font-extrabold text-amber-800">
            <span>Tiền thối khách</span>
            <span className="tabular-nums">{formatMoney(change)}</span>
          </div>
        )}
        {exchange && (
          <div className="mt-1 flex justify-between text-[15px] font-extrabold text-amber-800">
            <span>Trả lại khách tiền vé cũ</span>
            <span className="tabular-nums">{formatMoney(exchange.amount)}</span>
          </div>
        )}
      </Note>
      {removing && (
        <LineRefund key={removing.id} line={removing} onClose={() => setRemoving(null)} />
      )}
      <button
        type="button"
        onClick={finish}
        className="btn btn-primary mt-2 h-15 w-full text-[19px]"
      >
        <Icon name="printer" className="size-6" />
        Hoàn tất & In vé
      </button>
      {cancelConfirm || (
        <button type="button" onClick={onCancel} className="btn btn-danger mt-1.5 w-full">
          Hủy đơn
        </button>
      )}
    </div>
  )
}

const SumRow = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <div className="flex items-baseline justify-between text-[14px] text-slate-600">
    <span>{label}</span>
    {children}
  </div>
)
