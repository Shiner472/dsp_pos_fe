import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { TextInput } from '../../components/TextInput'
import { useAuditStore } from '../../stores/audit'
import { formatMoney, formatNumber } from '../../lib/money'
import { tendersLabel } from '../../lib/payment'
import { formatTime } from '../../lib/time'
import { listAreaCounters } from '../../services/catalog'
import { useOrderStore } from '../../stores/orders'
import { useTerminalStore } from '../../stores/terminal'
import { toast } from '../../stores/ui'
import type { Order } from '../../types'
import { AuditDialog } from './AuditDialog'
import { PILLS } from './labels'
import { OrderDialog } from './OrderDialog'

const COLUMNS =
  'grid grid-cols-[142px_74px_minmax(0,1fr)_48px_136px_100px_112px_20px] items-center gap-x-2'
export function OrdersPage() {
  const auditCount = useAuditStore((state) => state.entries.length)
  const orders = useOrderStore((state) => state.orders)
  const queue = useOrderStore((state) => state.queue)
  const counterId = useTerminalStore((state) => state.counterId) ?? ''
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [showAudit, setShowAudit] = useState(false)

  const text = query.trim().toUpperCase()
  const matches = (order: Order) =>
    order.id.toUpperCase().includes(text) || order.tickets.some((t) => t.code.includes(text))
  const area = new Set(listAreaCounters(counterId).map((counter) => counter.id))
  const areaOrders = orders.filter((order) => area.has(order.counterId))
  const list = areaOrders
    .filter((order) => !text || matches(order))
    .slice()
    .reverse()
  const unsent = new Set(queue.map((record) => record.refId))
  const opened = orders.find((order) => order.id === openId)

  const search = () => {
    const found = areaOrders.find(
      (order) =>
        order.kind !== 'REFUND' &&
        (order.id.toUpperCase() === text || order.tickets.some((ticket) => ticket.code === text)),
    )
    if (!found) return toast('Không tìm thấy đơn hoặc vé của khu này trên máy', 'error')
    setOpenId(found.id)
    setQuery('')
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col p-4">
      {opened ? (
        <OrderDialog
          key={opened.id}
          order={opened}
          onOpen={setOpenId}
          onClose={() => setOpenId(null)}
        />
      ) : (
      <div className="card flex min-h-0 flex-1 flex-col rounded-3xl! p-4">
        <div className="flex items-center gap-2">
          {/* Gợi ý nằm cùng đường chân chữ với tiêu đề */}
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <h1 className="shrink-0 text-[20px] font-black">Giao dịch trong ca</h1>
            <p className="min-w-0 text-[12.5px] leading-tight text-muted">
              Bấm vào một dòng để xem chi tiết bill
            </p>
          </div>
          <TextInput
            mode="code"
            value={query}
            onChange={setQuery}
            onEnter={search}
            label="Quét mã vé để hoàn / đổi"
            placeholder="Quét mã vé để hoàn / đổi"
            className="w-[240px]!"
          />
          <button type="button" onClick={search} className="btn btn-brand">
            Mở bill
          </button>
          <button type="button" onClick={() => setShowAudit(true)} className="btn btn-plain">
            Nhật ký thao tác ({auditCount})
          </button>
        </div>
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
          {/* Tiêu đề nằm trong vùng cuộn để thanh cuộn không làm lệch cột */}
          <div className={`${COLUMNS} sticky top-0 bg-white px-3 pb-1 text-[12px] font-bold tracking-wider text-slate-400`}>
            <div>MÃ ĐƠN</div>
            <div>GIỜ</div>
            <div>KHÁCH</div>
            <div className="text-center whitespace-nowrap">SỐ VÉ</div>
            <div>THANH TOÁN</div>
            <div className="text-right">TỔNG</div>
            <div className="text-right">TRẠNG THÁI</div>
          </div>
          {list.length === 0 && (
            <p className="mt-16 text-center text-muted">
              {text ? 'Không có đơn nào khớp.' : 'Chưa có giao dịch.'}
            </p>
          )}
          {list.map((order) => {
            const cash = order.tenders.length === 1 && order.tenders[0].method === 'cash'
            const [pill, tone] = PILLS[order.kind]
            const synced = !unsent.has(order.id)
            return (
              <button
                key={order.id}
                data-row
                type="button"
                onClick={() => setOpenId(order.id)}
                className={`${COLUMNS} min-h-16 w-full border-b border-slate-100 px-3 py-2 text-left text-[14px]`}
              >
                <span>
                  <b className="block text-[12.5px]">#{order.id}</b>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>
                    {pill}
                  </span>
                </span>
                <span className="tabular-nums">
                  {formatTime(order.createdAt)}
                </span>
                <span className="truncate">Khách vãng lai</span>
                <span className="text-center tabular-nums">{order.tickets.length}</span>
                <span>
                  {tendersLabel(order.tenders)}
                  {cash && order.total > 0 && (
                    <span className="block text-[11.5px] text-muted">
                      Đưa {formatNumber(order.tenders[0].given)} · Thối{' '}
                      {formatNumber(order.tenders[0].given - order.tenders[0].amount)}
                    </span>
                  )}
                </span>
                <b className={`text-right tabular-nums ${order.total < 0 ? 'text-danger' : ''}`}>
                  {formatMoney(order.total)}
                </b>
                <span className="flex flex-col items-end gap-0.5">
                  <span aria-label={synced ? 'Đã đồng bộ' : 'Chờ đồng bộ'}>
                    <Icon name="sync" className={`size-5 ${synced ? 'text-brand' : 'text-warn'}`} />
                  </span>
                </span>
                <Icon name="chevronRight" className="size-5 text-slate-400" />
              </button>
            )
          })}
        </div>
      </div>
      )}
      {showAudit && <AuditDialog onClose={() => setShowAudit(false)} />}
    </div>
  )
}
