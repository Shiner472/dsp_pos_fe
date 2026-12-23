import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { MoneyInput } from '../../components/MoneyInput'
import { Note } from '../../components/Note'
import { PinDialog } from '../../components/PinDialog'
import { TextInput } from '../../components/TextInput'
import { formatMoney, formatNumber } from '../../lib/money'
import { countCash, DENOMINATIONS, expectedCash, summarizeOrders, type CashCount } from '../../lib/shift'
import { formatTime } from '../../lib/time'
import { audit } from '../../stores/audit'
import { useOrderStore } from '../../stores/orders'
import { enqueuePrint } from '../../stores/print'
import { useSellStore } from '../../stores/sell'
import { logout, useSessionStore } from '../../stores/session'
import { closeShift, useShiftStore } from '../../stores/shift'
import type { Employee } from '../../types'

const MIN_REASON = 5

export function CloseShiftPage() {
  const shift = useShiftStore((state) => state.current)
  const { employee, forceCloser } = useSessionStore()
  const orders = useOrderStore((state) => state.orders)
  const { payment, items } = useSellStore()
  const [count, setCount] = useState<CashCount>({})
  const [touched, setTouched] = useState(false)
  const [reason, setReason] = useState('')
  const [approval, setApproval] = useState<{ by: Employee; variance: number } | null>(null)
  const [approving, setApproving] = useState(false)
  if (!shift || !employee) return null

  const summary = summarizeOrders(orders.filter((order) => order.shiftId === shift.id))
  const expected = expectedCash(shift.openingCash, summary)
  const counted = countCash(count)
  const isCounted = touched || expected === 0
  const variance = counted - expected
  // Đếm lại sau khi duyệt thì phải duyệt lại
  const approver = approval?.variance === variance ? approval.by : null
  const waitingPayment = !!payment && !payment.orderId
  const reasonOk = reason.trim().length >= MIN_REASON
  const canClose =
    !waitingPayment && isCounted && (variance === 0 || (reasonOk && approver !== null))

  const setQty = (value: number, qty: number) => {
    setTouched(true)
    setCount({ ...count, [value]: Math.max(0, qty) })
  }
  const close = () => {
    const closed = closeShift({
      closedBy: { code: (forceCloser ?? employee).code, name: (forceCloser ?? employee).name },
      forced: !!forceCloser,
      expectedCash: expected,
      countedCash: counted,
      variance,
      varianceReason: variance ? reason.trim() : '',
      varianceApprover: approver ? { code: approver.code, name: approver.name } : null,
      summary,
    })
    if (!closed) return
    audit(
      forceCloser ? 'Chốt ca hộ' : 'Chốt ca',
      `Dự kiến ${formatMoney(expected)} · đếm ${formatMoney(counted)} · chênh lệch ${formatMoney(variance)}`,
      { reason: variance ? reason.trim() : '', approver: approver ?? forceCloser },
    )
    enqueuePrint({
      kind: 'handover',
      label: `Biên bản bàn giao ca ${shift.cashier.name}`,
      refId: closed.id,
    })
    useSellStore.getState().reset()
    logout(`Ca của ${shift.cashier.name} đã chốt lúc ${formatTime(closed.closedAt)}.`)
  }

  const stats: [string, string][] = [
    ['Doanh thu ca', formatMoney(summary.revenue)],
    ['Tiền mặt', formatMoney(summary.cashIn - summary.cashRefund)],
    ['VietQR', formatMoney(summary.qr)],
    ['Thẻ / Ví', formatMoney(summary.card)],
  ]
  const cashRows: [string, string][] = [
    ['Tiền đầu ca', formatMoney(shift.openingCash)],
    ['+ Thu tiền mặt', formatMoney(summary.cashIn)],
    ['− Hoàn tiền mặt', formatMoney(summary.cashRefund)],
    ['= Tiền mặt dự kiến', formatMoney(expected)],
    ['Đếm thực tế', isCounted ? formatMoney(counted) : 'Chưa đếm'],
  ]
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <h1 className="text-[20px] font-extrabold">
        Chốt ca {shift.cashier.code} {shift.cashier.name}
        <span className="ml-3 text-[14px] font-normal text-muted">
          Mở lúc {formatTime(shift.openedAt)} · {summary.orderCount} đơn · {summary.ticketCount} vé
        </span>
      </h1>
      <div className="mt-3 grid grid-cols-4 gap-3">
        {stats.map(([label, value], index) => (
          <div
            key={label}
            className={`rounded-2xl px-4 py-2.5 ${index === 0 ? 'bg-brand text-white' : 'bg-brand-soft'}`}
          >
            <div className="text-[13px]">{label}</div>
            <div className="text-[22px] font-extrabold tabular-nums">{value}</div>
            {label === 'VietQR' && summary.pendingReconcile !== 0 && (
              <div className="text-[12px] font-bold text-amber-800">
                Chờ đối soát {formatMoney(summary.pendingReconcile)}
              </div>
            )}
          </div>
        ))}
      </div>
      {!payment && items.length > 0 && (
        <div className="mt-3">
          <Note tone="warn">Giỏ hàng chưa thanh toán sẽ bị xóa khi chốt ca.</Note>
        </div>
      )}
      <div className="mt-3 grid grid-cols-[1fr_310px] items-start gap-4">
        <section>
          <h2 className="field-label mb-2 text-brand">Đếm tiền mặt trong két theo mệnh giá</h2>
          <div className="grid grid-cols-2 gap-2">
            {DENOMINATIONS.map((value) => {
              const qty = count[value] ?? 0
              return (
                <div key={value} className="card flex items-center gap-1.5 p-2">
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-[15px] font-bold tabular-nums">{formatNumber(value)}</div>
                    <div className="text-[12px] text-muted tabular-nums">
                      {formatMoney(value * qty)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQty(value, qty - 1)}
                    aria-label={`Bớt tờ ${formatNumber(value)}`}
                    className="flex size-11 items-center justify-center rounded-xl bg-slate-100"
                  >
                    <Icon name="minus" />
                  </button>
                  <div className="w-16">
                    <MoneyInput
                      value={qty}
                      onChange={(next) => setQty(value, next)}
                      label={`Số tờ ${formatNumber(value)}`}
                      keyboard="num"
                      className="px-1! text-center!"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setQty(value, qty + 1)}
                    aria-label={`Thêm tờ ${formatNumber(value)}`}
                    className="flex size-11 items-center justify-center rounded-xl bg-brand text-white"
                  >
                    <Icon name="plus" />
                  </button>
                </div>
              )
            })}
          </div>
        </section>
        <section className="card p-4">
          {cashRows.map(([label, value]) => (
            <div key={label} className="flex justify-between border-b border-line py-1.5 text-[15px]">
              <span>{label}</span>
              <b className="tabular-nums">{value}</b>
            </div>
          ))}
          <div
            className={`mt-3 rounded-xl px-3 py-2 ${
              !isCounted
                ? 'bg-slate-100 text-muted'
                : variance === 0
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-rose-50 text-rose-800'
            }`}
          >
            <div className="text-[13px]">Chênh lệch</div>
            <div className="text-[24px] font-extrabold tabular-nums">
              {isCounted ? (variance > 0 ? '+' : '') + formatMoney(variance) : 'Chưa đếm'}
            </div>
          </div>
          {isCounted && variance !== 0 && (
            <div className="mt-3 flex flex-col gap-2">
              <TextInput
                value={reason}
                onChange={setReason}
                label="Lý do chênh lệch"
                placeholder="Lý do, ít nhất 5 ký tự"
              />
              {approver ? (
                <Note tone="ok">
                  Đã duyệt: {approver.name} ({approver.code})
                </Note>
              ) : (
                <button
                  type="button"
                  disabled={!reasonOk}
                  onClick={() => setApproving(true)}
                  className="btn btn-warn"
                >
                  Người duyệt nhập PIN
                </button>
              )}
            </div>
          )}
        </section>
      </div>
      <button
        type="button"
        disabled={!canClose}
        onClick={close}
        className="btn btn-primary mt-4 h-14 rounded-2xl! px-7! text-[17px]! font-black!"
      >
        CHỐT CA & IN BIÊN BẢN BÀN GIAO
      </button>
      {!canClose && (
        <p className="mt-1.5 text-[13px] text-muted">
          {waitingPayment
            ? 'Còn đơn chờ thanh toán, hoàn tất hoặc hủy đơn trước.'
            : isCounted
              ? 'Có chênh lệch: nhập lý do và nhờ người duyệt nhập PIN.'
              : 'Đếm tiền trong két trước khi chốt.'}
        </p>
      )}
      {approving && (
        <PinDialog
          title="Duyệt chênh lệch két"
          permission="pos.approve"
          info={
            <>
              Dự kiến {formatMoney(expected)}, đếm {formatMoney(counted)}, chênh lệch{' '}
              <b>{formatMoney(variance)}</b>. Lý do: {reason}
            </>
          }
          onClose={() => setApproving(false)}
          onApproved={(by) => {
            setApproval({ by, variance })
            setApproving(false)
          }}
        />
      )}
    </div>
  )
}
