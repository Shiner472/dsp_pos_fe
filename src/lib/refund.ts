import type { Order, Tender } from '../types'

export const childrenOf = (orders: Order[], parentId: string) =>
  orders.filter((order) => order.parentId === parentId)

/** Mã vé của bill đã được hoàn */
export const refundedCodes = (orders: Order[], orderId: string) =>
  new Set(
    childrenOf(orders, orderId)
      .filter((order) => order.kind === 'REFUND')
      .flatMap((order) => order.tickets.map((ticket) => ticket.code)),
  )

/**
 * Chia tiền hoàn theo hình thức đã thu, lấy từ dòng thanh toán cuối trở lên.
 * Trừ phần các bill hoàn trước đã trả. Kết quả là số dương.
 */
export function allocateRefund(order: Order, orders: Order[], amount: number): Tender[] {
  const refunds = childrenOf(orders, order.id).filter((child) => child.kind === 'REFUND')
  let rest = amount
  const result: Tender[] = []
  for (let i = order.tenders.length - 1; i >= 0; i--) {
    const tender = order.tenders[i]
    // Bill hoàn giữ đúng thứ tự dòng của bill gốc nên so theo chỉ số
    const returned = refunds.reduce((sum, child) => sum - (child.tenders[i]?.amount ?? 0), 0)
    const part = Math.max(0, Math.min(rest, tender.amount - returned))
    rest -= part
    result.unshift({ ...tender, amount: part, given: part })
  }
  return result
}
