import { useState, type ReactNode } from 'react'
import { Icon } from '../../components/Icon'
import { Note } from '../../components/Note'
import { formatMoney } from '../../lib/money'
import {
  allocatedAmount,
  cartQty,
  cartTotal,
  changeOf,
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

const HEADINGS = ['#', 'Số tiền', 'Hình thức', 'Khách đưa', 'Thối', 'Xác nhận', 'X']

export function PaymentPanel() {
  const { items, payment, exchange, pay, reset } = useSellStore()
  const partlyPaid = useSellStore(hasPaidLine)
  const { faulty, faultAccepted } = usePrintStore()
  const [askPrinter, setAskPrinter] = useState(false)

  const total = cartTotal(items)
  const qty = cartQty(items)
  const lines = payment?.lines ?? []
  const allocated = allocatedAmount(lines)
  const paid = paidAmount(lines)
  const full = lines.length >= MAX_PAYMENT_LINES
  const canPay = total > 0 && (!payment || (allocated < total && !full))

  const startPay = () => {
    if (faulty && !faultAccepted) setAskPrinter(true)
    else pay()
  }
  const cancel = () => {
    if (exchange) {
      audit('Hủy đơn đổi vé', `Đơn gốc ${exchange.parentId}, không vé nào bị hoàn`)
      toast('Đã hủy đổi vé, không vé nào bị hoàn')
    }
    reset()
  }

  return (
    <div className="flex max-h-[80%] shrink-0 flex-col border-t border-line px-3 pt-2 pb-2.5">
      {exchange && !payment?.orderId && (
        <Note className="mb-2 flex items-center gap-2 py-1.5!">
          <span className="flex-1 text-[13px]">
            <b>Đổi vé của đơn {exchange.parentId}.</b> Trả lại {exchange.tickets.length} vé,{' '}
            {formatMoney(exchange.amount)}.
          </span>
          <button type="button" disabled={partlyPaid} onClick={cancel} className="btn btn-plain px-3">
            Hủy đổi vé
          </button>
        </Note>
      )}
      <SumRow label={`Tạm tính (${qty} vé)`}>
        <span className="tabular-nums">{formatMoney(total)}</span>
      </SumRow>
      <div className="mt-1 flex items-end justify-between">
        <b className="text-[13px] text-muted">TỔNG THANH TOÁN</b>
        <span className="text-[32px] leading-none font-extrabold text-brand tabular-nums">
          {formatMoney(total)}
        </span>
      </div>
      {payment && (
        <div className="mt-1.5">
          <SumRow label="Đã trả">
            <b className="text-[16px] text-brand tabular-nums">{formatMoney(paid)}</b>
          </SumRow>
          <SumRow label="Còn lại">
            <b className="text-[20px] leading-tight text-amber-700 tabular-nums">
              {formatMoney(total - paid)}
            </b>
          </SumRow>
        </div>
      )}

      {payment?.orderId ? (
        <Completed orderId={payment.orderId} lines={lines} qty={qty} />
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
                {allocated > total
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
          ) : (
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
          <button
            type="button"
            disabled={(!items.length && !exchange) || partlyPaid}
            onClick={cancel}
            className="btn btn-danger mt-1.5 w-full shrink-0"
          >
            Hủy đơn
          </button>
          {partlyPaid && (
            <p className="mt-1 text-[12px] text-muted">
              Đã thu một phần nên không sửa vé và không hủy đơn được.
            </p>
          )}
        </>
      )}
    </div>
  )
}

function Completed({ orderId, lines, qty }: { orderId: string; lines: PaymentLine[]; qty: number }) {
  const faulty = usePrintStore((state) => state.faulty)
  const { reset, exchange } = useSellStore()
  const change = lines.reduce((sum, line) => sum + changeOf(line), 0)
  const finish = () => {
    enqueuePrint({ kind: 'order', label: `Bill ${orderId} và ${qty} vé`, refId: orderId })
    if (faulty) toast('Máy in đang hỏng, vé đã vào hàng chờ In bù', 'error')
    reset()
  }
  return (
    <div className="mt-2 min-h-0 overflow-y-auto">
      <Note tone="ok">
        <div className="text-[17px] font-extrabold">Đã thu đủ, đơn {orderId}</div>
        {lines.map((line) => (
          <div key={line.id} className="flex justify-between text-[14px]">
            <span>
              {methodLabel(line.method, line.staticQr)}
              {line.pendingReconcile && ' (chờ đối soát)'}
            </span>
            <b className="tabular-nums">{formatMoney(line.amount)}</b>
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
      <button
        type="button"
        onClick={finish}
        className="btn btn-primary mt-2 h-15 w-full text-[19px]"
      >
        <Icon name="printer" className="size-6" />
        Lưu vé & In bill
      </button>
    </div>
  )
}

const SumRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between text-[14px] text-slate-600">
    <span>{label}</span>
    {children}
  </div>
)
