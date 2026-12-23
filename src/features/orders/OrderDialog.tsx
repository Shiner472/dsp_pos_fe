import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { formatMoney, formatNumber } from '../../lib/money'
import { changeOf, methodLabel, tendersLabel } from '../../lib/payment'
import { childrenOf, refundedCodes } from '../../lib/refund'
import { dateKey, formatDate, formatTime } from '../../lib/time'
import { fetchScannedCodes } from '../../services/tickets'
import { useOrderStore } from '../../stores/orders'
import type { Order } from '../../types'
import { PILLS } from './labels'
import { TicketActionDialog, type TicketAction } from './TicketActionDialog'

const ROW = 'grid grid-cols-[minmax(0,1fr)_40px_86px_76px_96px] items-center gap-2'

interface OrderDialogProps {
  order: Order
  onOpen: (id: string) => void
  onClose: () => void
}

export function OrderDialog({ order, onOpen, onClose }: OrderDialogProps) {
  const { orders, queue } = useOrderStore()
  const [action, setAction] = useState<TicketAction | null>(null)
  const codes = order.tickets.map((ticket) => ticket.code)
  const scan = useQuery({
    queryKey: ['scanned', order.id],
    queryFn: () => fetchScannedCodes(codes),
    staleTime: 0,
  })
  const refunded = refundedCodes(orders, order.id)
  const related = [
    ...orders.filter((item) => item.id === order.parentId),
    ...childrenOf(orders, order.id),
  ]
  const blocked = new Map<string, string>()
  for (const code of codes) {
    if (refunded.has(code)) blocked.set(code, 'Đã hoàn')
    else if (scan.data?.has(code)) blocked.set(code, 'Đã quét cổng')
  }
  const usable = order.kind !== 'REFUND' && scan.isSuccess && blocked.size < codes.length

  if (action) {
    return (
      <TicketActionDialog
        action={action}
        order={order}
        blocked={blocked}
        onClose={() => setAction(null)}
        onDone={onClose}
      />
    )
  }
  const [pill, tone] = PILLS[order.kind]
  const synced = !queue.some((record) => record.refId === order.id)
  const sync = (
    <span aria-label={synced ? 'Đã đồng bộ' : 'Chờ đồng bộ'} className="flex">
      <Icon name="sync" className={`size-5 ${synced ? 'text-brand' : 'text-warn'}`} />
    </span>
  )
  const sign = order.total < 0 ? -1 : 1
  const lines = order.lines.map((line) => {
    const unit = Math.max(line.listPrice, line.price)
    return { ...line, unit, discount: (unit - line.price) * line.qty }
  })
  const subtotal = sign * lines.reduce((sum, line) => sum + line.unit * line.qty, 0)
  const when =
    dateKey(order.createdAt) === dateKey()
      ? formatTime(order.createdAt)
      : `${formatTime(order.createdAt)} ${formatDate(order.createdAt)}`

  return (
    <div className="card flex min-h-0 flex-1 flex-col rounded-3xl! p-4">
      <div className="flex items-center gap-3 border-b border-emerald-50 pb-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Quay lại danh sách"
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-deep text-white"
        >
          <Icon name="chevronRight" className="size-6 rotate-180" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-[18px] font-bold">Đơn #{order.id}</h1>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>{pill}</span>
          </div>
          {/* Thông tin và đơn liên quan chung một dòng */}
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px]">
            <p className="text-muted">
              {when} · {order.tickets.length} vé · {tendersLabel(order.tenders)}
            </p>
            {related.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2">
                <span>Đơn liên quan:</span>
              {related.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="-my-3 flex min-h-11 items-center font-bold text-brand underline"
                >
                  #{item.id}
                </button>
              ))}
              </div>
            )}
          </div>
        </div>
        {order.kind !== 'REFUND' && (
          <>
            <button
              type="button"
              disabled={!usable}
              onClick={() => setAction('refund')}
              className="btn btn-warn"
            >
              Hoàn vé
            </button>
            <button
              type="button"
              disabled={!usable}
              onClick={() => setAction('exchange')}
              className="btn btn-plain"
            >
              Đổi vé
            </button>
            <button
              type="button"
              disabled={!usable}
              onClick={() => setAction('reprint')}
              className="btn btn-plain"
            >
              In lại vé
            </button>
          </>
        )}
        {sync}
      </div>
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_300px] gap-4">
        <div className="flex min-h-0 flex-col rounded-2xl border border-emerald-50 px-3 py-2.5">
          <div className={`${ROW} pb-1.5 text-[11.5px] font-bold tracking-wider text-slate-400`}>
            <div>TÊN VÉ</div>
            <div className="text-center">SL</div>
            <div className="text-right">ĐƠN GIÁ</div>
            <div className="text-right">GIẢM</div>
            <div className="text-right">THÀNH TIỀN</div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {lines.map((line) => (
              <div
                key={`${line.productId}-${line.price}`}
                className={`${ROW} border-t border-slate-100 py-2 text-[14px] tabular-nums`}
              >
                <b className="truncate">{line.name}</b>
                <b className="text-center text-brand">×{line.qty}</b>
                <div className="text-right">{formatNumber(line.unit)}đ</div>
                <div className="text-right font-semibold text-orange-600">
                  {line.discount ? `−${formatNumber(line.discount)}đ` : '—'}
                </div>
                <b className="text-right">{formatMoney(line.price * line.qty)}</b>
              </div>
            ))}
          </div>
          <div className="border-t border-emerald-50 pt-2">
            <Pair label={`Tạm tính (${order.tickets.length} vé)`} value={formatMoney(subtotal)} />
            <div className="mt-1 flex items-end justify-between">
              <span className="text-[13px] font-bold text-muted">TỔNG THANH TOÁN</span>
              <b className="text-[28px] leading-none text-brand tabular-nums">
                {formatMoney(order.total)}
              </b>
            </div>
          </div>
        </div>
        <div className="flex min-h-0 flex-col gap-2.5 overflow-y-auto">
          <Block title="KHÁCH HÀNG">
            <div className="text-[15px]">Khách vãng lai</div>
          </Block>
          <Block title="THANH TOÁN">
            <Pair label="Phương thức" value={tendersLabel(order.tenders)} />
            {order.tenders
              .filter((tender) => tender.amount !== 0)
              .map((tender, index) => (
                <Pair
                  key={index}
                  label={`Dòng ${index + 1} · ${methodLabel(tender.method, tender.staticQr)}`}
                  value={`${formatMoney(tender.amount)}${
                    changeOf(tender) > 0
                      ? ` (đưa ${formatMoney(tender.given)}, thối ${formatMoney(changeOf(tender))})`
                      : ''
                  }`}
                />
              ))}
            <Pair label="Tổng" value={formatMoney(order.total)} />
            {order.approver && (
              <Pair label="Ghi chú" value={`${order.reason} · duyệt: ${order.approver.name}`} />
            )}
            <Pair label="Thời gian" value={when} />
            <Pair label="Đồng bộ" value={sync} />
          </Block>
          <Block title="HÓA ĐƠN VAT">
            <div className="text-[13px] text-slate-400">Không yêu cầu xuất hóa đơn VAT</div>
          </Block>
        </div>
      </div>
    </div>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1 rounded-2xl bg-slate-50 px-3 py-2.5">
      <h2 className="text-[10.5px] font-bold tracking-wider text-brand">{title}</h2>
      {children}
    </section>
  )
}

function Pair({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-2.5 text-[13px] text-slate-600">
      <span>{label}</span>
      <b className="text-right text-ink">{value}</b>
    </div>
  )
}
