import type { OrderKind } from '../../types'

/** Nhãn loại đơn trên bảng và chi tiết Giao dịch ca: chữ và màu */
export const PILLS: Record<OrderKind, [string, string]> = {
  SALE: ['Bán', 'bg-emerald-100 text-emerald-800'],
  REFUND: ['Hoàn', 'bg-rose-100 text-rose-800'],
  SUPPLEMENT: ['Đổi', 'bg-amber-100 text-amber-900'],
}
