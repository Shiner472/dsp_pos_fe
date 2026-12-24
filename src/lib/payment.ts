import type { CartItem, PaymentBatch, PaymentLine, Tender, TenderMethod } from '../types'

export const MAX_PAYMENT_LINES = 5

export const cartTotal = (items: Pick<CartItem, 'price' | 'qty'>[]) =>
  items.reduce((sum, item) => sum + item.price * item.qty, 0)

export const cartQty = (items: Pick<CartItem, 'qty'>[]) =>
  items.reduce((sum, item) => sum + item.qty, 0)

type Amounts = Pick<PaymentLine, 'amount' | 'status'>[]

export const allocatedAmount = (lines: Pick<PaymentLine, 'amount'>[]) =>
  lines.reduce((sum, line) => sum + line.amount, 0)

export const paidAmount = (lines: Amounts) =>
  allocatedAmount(lines.filter((line) => line.status === 'OK'))

export const changeOf = (line: Pick<Tender, 'method' | 'amount' | 'given'>) =>
  line.method === 'cash' ? Math.max(0, line.given - line.amount) : 0

export const createLine = (id: number, amount: number): PaymentLine => ({
  id,
  method: 'cash',
  amount,
  given: amount,
  status: 'EDIT',
  at: null,
  staticQr: false,
  pendingReconcile: false,
  amountEdited: false,
  givenEdited: false,
})

/** Thêm dòng cho phần chưa chia; trả về nguyên mảng cũ nếu không thêm được */
export function addLine(lines: PaymentLine[], total: number) {
  const rest = total - allocatedAmount(lines)
  if (rest <= 0 || lines.length >= MAX_PAYMENT_LINES) return lines
  const nextId = Math.max(0, ...lines.map((line) => line.id)) + 1
  return [...lines, createLine(nextId, rest)]
}

/** Khi tổng đơn đổi: các dòng nhân viên chưa tự sửa số tiền sẽ tự chia lại */
export function rebalance(lines: PaymentLine[], total: number) {
  const isFixed = (line: PaymentLine) => line.status !== 'EDIT' || line.amountEdited
  let rest = total - allocatedAmount(lines.filter(isFixed))
  return lines.map((line) => {
    if (isFixed(line)) return line
    const amount = Math.max(0, rest)
    rest -= amount
    return { ...line, amount, given: line.givenEdited ? line.given : amount }
  })
}

/** Trả lại tiền thừa: trừ vào các lần thu tiền mặt, lần thu sau trừ trước */
export function refundCash(lines: PaymentLine[], excess: number) {
  let rest = excess
  return [...lines]
    .reverse()
    .map((line) => {
      if (rest <= 0 || line.status !== 'OK' || line.method !== 'cash') return line
      const back = Math.min(rest, line.amount)
      rest -= back
      return { ...line, amount: line.amount - back }
    })
    .reverse()
    .filter((line) => line.amount > 0)
}

/** Vé trong giỏ chưa thuộc đợt thu nào */
function uncovered(items: CartItem[], batches: PaymentBatch[]) {
  return items
    .map((item) => ({
      item,
      qty: item.qty - batches.reduce((sum, b) => sum + (b.tickets[item.productId] ?? 0), 0),
    }))
    .filter(({ qty }) => qty > 0)
}

/** Giỏ bớt vé thì các đợt thu cũng bớt, đợt sau bớt trước */
export function trimBatches(batches: PaymentBatch[], items: CartItem[]) {
  const left = new Map(items.map((item) => [item.productId, item.qty]))
  return batches.map((batch) => {
    const tickets: Record<string, number> = {}
    for (const [productId, qty] of Object.entries(batch.tickets)) {
      const keep = Math.min(qty, left.get(productId) ?? 0)
      if (keep > 0) tickets[productId] = keep
      left.set(productId, (left.get(productId) ?? 0) - keep)
    }
    return { ...batch, tickets }
  })
}

/** Vừa thu đủ: các lần trả chưa thuộc đợt nào gộp thành một đợt cho những vé còn lại */
export function sealBatch(lines: PaymentLine[], batches: PaymentBatch[], items: CartItem[]) {
  const fresh = (line: PaymentLine) => line.status === 'OK' && !line.batch
  if (!isFullyPaid(lines, cartTotal(items)) || !lines.some(fresh)) return { lines, batches }
  const id = Math.max(0, ...batches.map((batch) => batch.id)) + 1
  const tickets = Object.fromEntries(
    uncovered(items, batches).map(({ item, qty }) => [item.productId, qty]),
  )
  return {
    lines: lines.map((line) => (fresh(line) ? { ...line, batch: id } : line)),
    batches: [...batches, { id, tickets }],
  }
}

/** Đổi vé ngang giá (không thu thêm): vé mới thuộc đợt đang dư tiền nhiều nhất */
export function coverSwapped(lines: PaymentLine[], batches: PaymentBatch[], items: CartItem[]) {
  const loose = uncovered(items, batches)
  const hasFresh = lines.some((line) => line.status === 'OK' && !line.batch)
  if (!batches.length || hasFresh || !loose.length || !isFullyPaid(lines, cartTotal(items))) {
    return batches
  }
  const prices = new Map(items.map((item) => [item.productId, item.price]))
  const next = batches.map((batch) => ({ ...batch, tickets: { ...batch.tickets } }))
  const spare = (batch: PaymentBatch) =>
    allocatedAmount(lines.filter((line) => line.batch === batch.id)) -
    Object.entries(batch.tickets).reduce((sum, [id, qty]) => sum + (prices.get(id) ?? 0) * qty, 0)
  for (const { item, qty } of loose) {
    for (let n = 0; n < qty; n++) {
      const target = next.reduce((best, batch) => (spare(batch) > spare(best) ? batch : best))
      target.tickets[item.productId] = (target.tickets[item.productId] ?? 0) + 1
    }
  }
  return next
}

/** Lý do dòng chưa xác nhận được, null là hợp lệ */
export function lineError(line: PaymentLine, lines: PaymentLine[], total: number) {
  if (line.amount <= 0) return 'Nhập số tiền'
  const over = allocatedAmount(lines) - total
  if (over > 0) return 'over'
  if (line.method === 'cash' && line.given < line.amount) return 'Khách đưa thiếu'
  return null
}

export const isFullyPaid = (lines: PaymentLine[], total: number) =>
  total > 0 && paidAmount(lines) === total

export const methodLabel = (method: TenderMethod, staticQr = false) =>
  method === 'cash' ? 'Tiền mặt' : method === 'card' ? 'Thẻ / Ví' : staticQr ? 'QR tĩnh' : 'VietQR'

export const tendersLabel = (tenders: Tender[]) => {
  const used = tenders.filter((tender) => tender.amount !== 0)
  const list = used.length ? used : tenders
  return list.length > 1 ? 'Nhiều hình thức' : methodLabel(list[0].method, list[0].staticQr)
}
