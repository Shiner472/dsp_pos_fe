import type { Order } from '../types'
import { dateKey, formatTime } from './time'

export interface ReportFilter {
  fromDate: string
  toDate: string
  fromTime: string
  toTime: string
  ticketName: string
  counterId: string
  cashierCode: string
}

export interface SalesRow {
  name: string
  price: number
  refunded: number
  net: number
  amount: number
}

const inRange = (order: Order, f: ReportFilter) => {
  const date = dateKey(order.createdAt)
  const time = formatTime(order.createdAt)
  return (
    date >= f.fromDate &&
    date <= f.toDate &&
    time >= f.fromTime &&
    time <= f.toTime &&
    (!f.counterId || order.counterId === f.counterId) &&
    (!f.cashierCode || order.cashier.code === f.cashierCode)
  )
}

export function salesReport(orders: Order[], filter: ReportFilter) {
  const rows = new Map<string, SalesRow>()
  let pending = 0
  for (const order of orders) {
    if (!inRange(order, filter)) continue
    const isRefund = order.kind === 'REFUND'
    for (const ticket of order.tickets) {
      if (filter.ticketName && ticket.name !== filter.ticketName) continue
      const key = `${ticket.name}|${ticket.price}`
      const row = rows.get(key) ?? {
        name: ticket.name,
        price: ticket.price,
        refunded: 0,
        net: 0,
        amount: 0,
      }
      if (isRefund) row.refunded += 1
      row.net += isRefund ? -1 : 1
      row.amount += isRefund ? -ticket.price : ticket.price
      rows.set(key, row)
    }
    if (!filter.ticketName) {
      for (const t of order.tenders) if (t.pendingReconcile) pending += t.amount
    }
  }
  const list = [...rows.values()]
  return {
    rows: list,
    refunded: list.reduce((sum, row) => sum + row.refunded, 0),
    net: list.reduce((sum, row) => sum + row.net, 0),
    amount: list.reduce((sum, row) => sum + row.amount, 0),
    /** Khoản QR chưa có xác nhận ngân hàng, đã nằm trong amount */
    pending,
  }
}

export interface RefundRow {
  code: string
  /** Mã biên lai gốc */
  orderId: string
  soldAt: string
  name: string
  listPrice: number
  /** Giảm trên vé lúc bán; app chưa có giảm trên cả hóa đơn */
  discount: number
  amount: number
  cashier: string
  at: string
  counterId: string
}

export interface RefundFilter {
  /** false: chỉ lọc theo ngày, bỏ qua giờ */
  useTime: boolean
  orderQuery: string
  zoneCounterIds: string[] | null
  dayPart: '' | 'am' | 'pm' | 'ev'
}

const dayPartOf = (time: string) => (time < '12:00' ? 'am' : time < '18:00' ? 'pm' : 'ev')

export function refundReport(orders: Order[], filter: ReportFilter, extra: RefundFilter) {
  const query = extra.orderQuery.trim().toLowerCase()
  const byId = new Map(orders.map((order) => [order.id, order]))
  const range = extra.useTime ? filter : { ...filter, fromTime: '00:00', toTime: '23:59' }
  const rows: RefundRow[] = orders
    .filter((order) => order.kind === 'REFUND' && inRange(order, range))
    .filter((order) => !query || (order.parentId ?? order.id).toLowerCase().includes(query))
    .filter((order) => !extra.zoneCounterIds || extra.zoneCounterIds.includes(order.counterId))
    .filter((order) => !extra.dayPart || dayPartOf(formatTime(order.createdAt)) === extra.dayPart)
    .flatMap((order) => {
      const origin = order.parentId ? byId.get(order.parentId) : undefined
      return order.tickets
        .filter((ticket) => !filter.ticketName || ticket.name === filter.ticketName)
        .map((ticket) => {
          const line = origin?.lines.find((l) => l.name === ticket.name && l.price === ticket.price)
          const listPrice = line?.listPrice ?? ticket.price
          return {
            code: ticket.code,
            orderId: order.parentId ?? order.id,
            soldAt: origin?.createdAt ?? order.createdAt,
            name: ticket.name,
            listPrice,
            discount: listPrice - ticket.price,
            amount: ticket.price,
            cashier: `${order.cashier.code} · ${order.cashier.name}`,
            at: order.createdAt,
            counterId: order.counterId,
          }
        })
    })
  const sum = (key: 'listPrice' | 'discount' | 'amount') =>
    rows.reduce((total, row) => total + row[key], 0)
  return { rows, listPrice: sum('listPrice'), discount: sum('discount'), amount: sum('amount') }
}
