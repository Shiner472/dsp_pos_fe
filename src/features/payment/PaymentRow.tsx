import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { MoneyInput } from '../../components/MoneyInput'
import { TextInput } from '../../components/TextInput'
import { useSwipeLeft } from '../../hooks/useSwipeLeft'
import { formatMoney } from '../../lib/money'
import { cartTotal, changeOf, lineError, methodLabel } from '../../lib/payment'
import { formatTime } from '../../lib/time'
import { transferContent } from '../../lib/transferContent'
import { qrPayload, watchTransfer } from '../../services/payment'
import { audit } from '../../stores/audit'
import { useSellStore } from '../../stores/sell'
import { useUiStore } from '../../stores/ui'
import type { PaymentLine, TenderMethod } from '../../types'
import { LineRefund } from './RefundConfirm'

const METHODS: TenderMethod[] = ['cash', 'qr', 'card']
const CONFIRM_LABEL = { cash: 'Thu tiền', qr: 'Tạo QR', card: 'Cà thẻ' }

export function PaymentRow({ line, index }: { line: PaymentLine; index: number }) {
  const { items, payment, updateLine, removeLine, confirmLine, editLine } = useSellStore()
  const online = useUiStore((state) => state.online)
  const editing = line.status === 'EDIT'
  const done = line.status === 'OK'
  const cash = line.method === 'cash'
  const [refunding, setRefunding] = useState(false)
  // Dòng đã thu tiền: hỏi đã trả khách chưa rồi mới xóa
  const remove = () => (done ? setRefunding(true) : removeLine(line.id))
  const swipe = useSwipeLeft(remove, true)
  const error = lineError(line, payment?.lines ?? [], cartTotal(items))
  const short = cash && line.given < line.amount
  const blocked = line.method === 'card' && !online

  const setAmount = (amount: number) =>
    updateLine(line.id, {
      amount,
      amountEdited: true,
      ...(line.givenEdited ? {} : { given: amount }),
    })

  // Dòng mới hoặc vừa mở phần chờ thì cuộn tới để thấy hết
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    row.current?.scrollIntoView({ block: 'nearest' })
  }, [line.status, refunding])

  const change = !cash ? '—' : short ? 'Thiếu' : formatMoney(changeOf(line))
  const doneNote = [
    line.approvalCode && `Chuẩn chi ${line.approvalCode}`,
    line.pendingReconcile && 'Chờ đối soát',
  ].filter(Boolean)

  return (
    <div
      ref={row}
      role="row"
      data-kb-zone="payment"
      className="relative overflow-hidden border-t border-slate-200 bg-danger">
      <span className="absolute inset-y-0 right-4 flex items-center text-[14px] font-bold text-white">
        Xóa dòng
      </span>
      <div
        {...swipe.handlers}
        style={{ transform: `translateX(${swipe.offset}px)`, touchAction: 'pan-y' }}
        className={`relative py-1.5 ${done ? 'bg-emerald-50' : editing ? 'bg-white' : 'bg-amber-50'}`}
      >
        <div className="payment-columns min-h-11">
          <span
            role="cell"
            className="flex size-[22px] items-center justify-center rounded-full bg-brand text-[12px] font-extrabold text-white"
          >
            {index + 1}
          </span>
          {editing ? (
            <MoneyInput
              value={line.amount}
              onChange={setAmount}
              label={`Số tiền dòng ${index + 1}`}
              invalid={error === 'over' || line.amount === 0}
              className="px-1!"
            />
          ) : (
            <Amount value={line.amount} />
          )}
          {editing ? (
            <select
              aria-label={`Hình thức dòng ${index + 1}`}
              value={line.method}
              onChange={(event) =>
                updateLine(line.id, { method: event.target.value as TenderMethod })
              }
              className="field px-0.5! text-[13px]!"
            >
              {METHODS.map((method) => (
                <option key={method} value={method} disabled={method === 'card' && !online}>
                  {methodLabel(method, !online)}
                  {method === 'card' && !online ? ' (mất mạng)' : ''}
                </option>
              ))}
            </select>
          ) : (
            // Ghi chú đặt nổi bên dưới để tên hình thức vẫn thẳng hàng với các cột khác
            <span role="cell" className="relative text-center">
              <b className="text-[13px]">{methodLabel(line.method, line.staticQr)}</b>
              {done && doneNote.length > 0 && (
                <span className="absolute top-full left-1/2 -translate-x-1/2 text-[11px] leading-none font-bold whitespace-nowrap text-emerald-900">
                  {doneNote.join(', ')}
                </span>
              )}
            </span>
          )}
          {!cash ? (
            <span role="cell" className="text-center text-slate-400">
              —
            </span>
          ) : editing ? (
            <MoneyInput
              value={line.given}
              onChange={(given) => updateLine(line.id, { given, givenEdited: true })}
              label={`Khách đưa dòng ${index + 1}`}
              invalid={short}
              className="px-1!"
            />
          ) : (
            <Amount value={line.given} />
          )}
          <span
            role="cell"
            className={`text-right text-[12px] font-extrabold tabular-nums ${
              !cash ? 'text-slate-400' : short ? 'text-danger' : 'text-amber-700'
            }`}
          >
            {change}
          </span>
          {done ? (
            <span
              role="cell"
              className="flex items-center justify-center gap-0.5 text-[13px] font-extrabold text-emerald-700"
            >
              <Icon name="check" className="size-4" />
              {line.at && formatTime(line.at)}
            </span>
          ) : editing ? (
            <button
              type="button"
              disabled={!!error || blocked}
              onClick={() => confirmLine(line.id, !online)}
              className="btn btn-brand px-0! text-[13px]"
            >
              {line.method === 'qr' && !online ? 'Hiện QR' : CONFIRM_LABEL[line.method]}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => editLine(line.id)}
              className="btn btn-plain px-0! text-[13px]"
            >
              Sửa
            </button>
          )}
          <button
            type="button"
            onClick={remove}
            aria-label={`Xóa dòng ${index + 1}`}
            className="flex h-11 items-center justify-center rounded-lg bg-slate-100 text-slate-500"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>
        {refunding && (
          <div className="px-2">
            <LineRefund line={line} onClose={() => setRefunding(false)} />
          </div>
        )}
        {line.status === 'WAIT' && <Waiting line={line} />}
      </div>
    </div>
  )
}

const Amount = ({ value }: { value: number }) => (
  <b role="cell" className="pr-1 text-right text-[14px] tabular-nums">
    {formatMoney(value)}
  </b>
)

function Waiting({ line }: { line: PaymentLine }) {
  const { payment, settleLine } = useSellStore()
  const [approvalCode, setApprovalCode] = useState('')
  const content = transferContent(payment?.id ?? '', line.id)
  const isQr = line.method === 'qr'

  // Có cổng ngân hàng thì dòng tự hoàn tất khi nhận báo có
  useEffect(() => {
    if (!watchTransfer || !isQr || line.staticQr) return
    return watchTransfer(content, line.amount, () => settleLine(line.id, { pendingReconcile: false }))
  }, [content, isQr, line.amount, line.id, line.staticQr, settleLine])

  if (isQr) {
    const payload = qrPayload(line.amount, content, line.staticQr)
    const confirm = () => {
      audit(
        'Xác nhận chuyển khoản thủ công',
        `${formatMoney(line.amount)} · nội dung ${content} · chờ đối soát`,
      )
      settleLine(line.id, { pendingReconcile: true })
    }
    return (
      <div className="mt-1.5 flex gap-3 px-2">
        <div className="flex size-[124px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white p-1.5 text-center text-[12px] leading-tight text-danger">
          {payload ? (
            <QRCodeSVG value={payload} size={110} />
          ) : (
            'Chưa cấu hình tài khoản nhận tiền'
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col text-[13px]">
          <div>
            {line.staticQr ? 'Khách tự nhập ' : 'Nội dung CK: '}
            <b>{line.staticQr ? formatMoney(line.amount) : content}</b>
          </div>
          <div className="text-amber-800">
            {line.staticQr ? 'Xem biên lai trên máy khách' : 'Kiểm tra tiền đã vào tài khoản'} rồi xác nhận.
            Khoản này chờ đối soát.
          </div>
          <button type="button" onClick={confirm} className="btn btn-brand mt-auto px-2">
            {line.staticQr ? 'Đã xem biên lai, xác nhận' : 'Đã nhận tiền, xác nhận'}
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="mt-1 pr-2 pl-8">
      <p className="mb-1.5 text-[13px] text-amber-900">
        Cà thẻ xong, nhập mã chuẩn chi in trên biên lai.
      </p>
      <div className="flex gap-2">
        <TextInput
          mode="code"
          value={approvalCode}
          onChange={(value) => setApprovalCode(value.toUpperCase())}
          label="Mã chuẩn chi"
          placeholder="Mã chuẩn chi"
          maxLength={12}
          className="flex-1"
        />
        <button
          type="button"
          disabled={approvalCode.trim().length < 4}
          onClick={() =>
            settleLine(line.id, { pendingReconcile: false, approvalCode: approvalCode.trim() })
          }
          className="btn btn-brand px-3"
        >
          Xác nhận
        </button>
      </div>
    </div>
  )
}
