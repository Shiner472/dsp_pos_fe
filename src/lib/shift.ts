import type { Order, ShiftSummary } from '../types'

export const DENOMINATIONS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000]

export type CashCount = Partial<Record<number, number>>

export const countCash = (count: CashCount) =>
  DENOMINATIONS.reduce((sum, value) => sum + value * (count[value] ?? 0), 0)

export function summarizeOrders(orders: Order[]): ShiftSummary {
  const summary: ShiftSummary = {
    orderCount: 0,
    ticketCount: 0,
    revenue: 0,
    cashIn: 0,
    cashRefund: 0,
    qr: 0,
    card: 0,
    pendingReconcile: 0,
  }
  for (const order of orders) {
    if (order.kind === 'REFUND') summary.ticketCount -= order.tickets.length
    else {
      summary.orderCount += 1
      summary.ticketCount += order.tickets.length
    }
    for (const tender of order.tenders) {
      // Khoản chờ đối soát vẫn nằm trong doanh thu, cộng riêng thêm để hiện cho người chốt ca
      if (tender.pendingReconcile) summary.pendingReconcile += tender.amount
      summary.revenue += tender.amount
      if (tender.method === 'qr') summary.qr += tender.amount
      else if (tender.method === 'card') summary.card += tender.amount
      else if (tender.amount < 0) summary.cashRefund -= tender.amount
      else summary.cashIn += tender.amount
    }
  }
  return summary
}

/** Tiền mặt dự kiến = đầu ca + thu tiền mặt − hoàn tiền mặt */
export const expectedCash = (openingCash: number, summary: ShiftSummary) =>
  openingCash + summary.cashIn - summary.cashRefund
