import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  addLine,
  cartTotal,
  coverSwapped,
  createLine,
  isFullyPaid,
  lineError,
  methodLabel,
  paidAmount,
  rebalance,
  refundCash,
  sealBatch,
  trimBatches,
} from '../lib/payment'
import { formatMoney } from '../lib/money'
import { newId } from '../lib/id'
import { getCounter } from '../services/catalog'
import type { CartItem, ExchangeDraft, PaymentBatch, PaymentLine, Product } from '../types'
import { audit } from './audit'
import { useOrderStore } from './orders'
import { useSessionStore } from './session'
import { useShiftStore } from './shift'
import { localJson } from './storage'

interface Payment {
  /** Khóa chống ghi trùng đơn */
  id: string
  lines: PaymentLine[]
  /** Vé của từng đợt thu, để xóa khoản thu thì bỏ đúng vé */
  batches?: PaymentBatch[]
  /** Có giá trị khi đã thu đủ và đơn đã được ghi */
  orderId: string | null
}

interface SellState {
  items: CartItem[]
  payment: Payment | null
  exchange: ExchangeDraft | null
  priceChanged: boolean
  /** Đơn mới thấp hơn số đã thu: xác nhận đã trả phần dư bằng tiền mặt */
  confirmRefund: () => void
  addProduct: (product: Product) => void
  setQty: (productId: string, qty: number) => void
  overridePrice: (productId: string, price: number) => void
  /** Bảng giá mới: tính lại giỏ, trừ dòng đã sửa giá tay và đơn đang thanh toán */
  applyPrices: (products: Product[]) => void
  dismissPriceChange: () => void
  pay: () => void
  updateLine: (id: number, patch: Partial<PaymentLine>) => void
  /** Chỉ bỏ lần trả này, giữ nguyên vé */
  removeLine: (id: number) => void
  /** Bỏ cả đợt thu: mọi lần trả của đợt và các vé đợt đó trả cho */
  removeBatch: (batchId: number) => void
  /** Tiền mặt sang OK ngay, hình thức khác sang WAIT */
  confirmLine: (id: number, staticQr?: boolean) => void
  editLine: (id: number) => void
  settleLine: (id: number, result: Pick<PaymentLine, 'pendingReconcile' | 'approvalCode'>) => void
  /** Ghi đơn khi bấm Hoàn tất & In vé và đã thu đủ. Gọi lặp vẫn chỉ ra một đơn. */
  finalize: () => void
  startExchange: (exchange: ExchangeDraft) => void
  /** Hủy đơn chưa in bill; tiền đã thu phải được xác nhận trả trước khi gọi */
  cancelOrder: () => void
  reset: () => void
}
import { showPaidNotice, toast } from './ui'

const empty = { items: [], payment: null, exchange: null, priceChanged: false }

/** Chưa in bill thì sửa giỏ lúc nào cũng được; chỉ khóa khi đơn đã ghi */
export const isCartLocked = (state: Pick<SellState, 'payment'>) =>
  !!state.payment && state.payment.orderId !== null

export const hasPaidLine = (state: Pick<SellState, 'payment'>) =>
  !!state.payment?.lines.some((line) => line.status === 'OK')

const describe = (line: PaymentLine) =>
  `${formatMoney(line.amount)} (${methodLabel(line.method, line.staticQr)})`

export const useSellStore = create<SellState>()(
  persist(
    (set, get) => {
      const setItems = (items: CartItem[]) => {
        const { payment } = get()
        const total = cartTotal(items)
        const paid = payment?.lines.filter((line) => line.status === 'OK') ?? []
        if (!payment || (!items.length && !paid.length)) {
          set({ items, payment: null })
          return
        }
        // Đổi vé khi đang chờ QR, cà thẻ: hủy lượt chờ, tạo lại theo số tiền mới
        const waiting = payment.lines.some((line) => line.status === 'WAIT')
        if (waiting) toast('Đã hủy mã đang chờ, tạo lại theo số tiền mới')
        const open = payment.lines.map((line) =>
          line.status === 'WAIT' ? { ...line, status: 'EDIT' as const, at: null } : line,
        )
        // Dòng chưa thu không còn gì để thu thì bỏ
        const lines = rebalance(open, total).filter(
          (line) => line.status === 'OK' || line.amount > 0 || line.amountEdited,
        )
        const batches = coverSwapped(lines, trimBatches(payment.batches ?? [], items), items)
        set({ items, payment: lines.length ? { ...payment, lines, batches } : null })
      }
      const setLines = (map: (lines: PaymentLine[]) => PaymentLine[]) =>
        set(({ payment }) => {
          if (!payment || payment.orderId) return {}
          const lines = map(payment.lines)
          return { payment: lines.length ? { ...payment, lines } : null }
        })
      const patchLine = (id: number, patch: Partial<PaymentLine>) =>
        setLines((lines) => lines.map((line) => (line.id === id ? { ...line, ...patch } : line)))
      // Gọi sau mỗi lần tiền thay đổi
      const seal = () => {
        const { items, payment } = get()
        if (!payment || payment.orderId) return
        const sealed = sealBatch(payment.lines, payment.batches ?? [], items)
        set({ payment: { ...payment, ...sealed } })
      }
      const lineOf = (id: number) => get().payment?.lines.find((line) => line.id === id)

      return {
        ...empty,

        addProduct: (product) => {
          const { items } = get()
          if (isCartLocked(get())) return
          const found = items.find((item) => item.productId === product.id)
          setItems(
            found
              ? items.map((item) => (item === found ? { ...item, qty: item.qty + 1 } : item))
              : [
                  ...items,
                  {
                    productId: product.id,
                    categoryId: product.categoryId,
                    name: product.name,
                    listPrice: product.price,
                    price: product.price,
                    qty: 1,
                    overridden: false,
                  },
                ],
          )
        },
        setQty: (productId, qty) => {
          if (isCartLocked(get())) return
          setItems(
            get()
              .items.map((item) => (item.productId === productId ? { ...item, qty } : item))
              .filter((item) => item.qty > 0),
          )
        },
        overridePrice: (productId, price) => {
          if (isCartLocked(get())) return
          setItems(
            get().items.map((item) =>
              item.productId === productId
                ? { ...item, price, overridden: price !== item.listPrice }
                : item,
            ),
          )
        },
        applyPrices: (products) => {
          const { items, payment } = get()
          if (payment) return
          const prices = new Map(products.map((product) => [product.id, product.price]))
          const stale = items.some(
            (item) => (prices.get(item.productId) ?? item.listPrice) !== item.listPrice,
          )
          if (!stale) return
          set({
            priceChanged: true,
            items: items.map((item) => {
              const listPrice = prices.get(item.productId) ?? item.listPrice
              return { ...item, listPrice, price: item.overridden ? item.price : listPrice }
            }),
          })
        },
        dismissPriceChange: () => set({ priceChanged: false }),
        confirmRefund: () => {
          const { items, payment } = get()
          if (!payment) return
          const excess = paidAmount(payment.lines) - cartTotal(items)
          if (excess <= 0) return
          audit('Trả lại tiền khi sửa vé', `Trả khách ${formatMoney(excess)} tiền mặt`)
          const lines = refundCash(payment.lines, excess)
          set({ payment: items.length && lines.length ? { ...payment, lines } : null })
          seal()
        },
        pay: () => {
          const { items, payment } = get()
          const total = cartTotal(items)
          if (total <= 0) return
          if (payment) setLines((lines) => addLine(lines, total))
          else {
            set({
              payment: { id: newId(), lines: [createLine(1, total)], orderId: null },
            })
          }
        },
        updateLine: (id, patch) => {
          if (lineOf(id)?.status === 'EDIT') patchLine(id, patch)
        },
        removeLine: (id) => {
          const line = lineOf(id)
          const { payment } = get()
          if (!line || !payment) return
          // Giao diện đã hỏi xác nhận trả tiền trước khi xóa dòng đã thu
          if (line.status === 'OK') {
            audit('Xóa dòng đã thu', `Đã trả khách ${describe(line)}`)
          }
          // Đợt của lần trả này không còn đủ tiền: giải tán, các lần còn lại gộp vào đợt sau
          const lines = payment.lines
            .filter((l) => l.id !== id)
            .map((l) => (line.batch && l.batch === line.batch ? { ...l, batch: undefined } : l))
          const batches = (payment.batches ?? []).filter((batch) => batch.id !== line.batch)
          set({ payment: lines.length ? { ...payment, lines, batches } : null })
        },
        removeBatch: (batchId) => {
          const { items, payment } = get()
          const batch = payment?.batches?.find((b) => b.id === batchId)
          if (!payment || payment.orderId || !batch) return
          const gone = payment.lines.filter((line) => line.batch === batchId)
          const tickets = items
            .filter((item) => batch.tickets[item.productId])
            .map((item) => `${batch.tickets[item.productId]} ${item.name}`)
          audit(
            'Bỏ đợt thu và vé',
            `Đã trả khách ${gone.map(describe).join(', ')} · bỏ ${tickets.join(', ')}`,
          )
          set({
            payment: {
              ...payment,
              lines: payment.lines.filter((line) => line.batch !== batchId),
              batches: payment.batches?.filter((b) => b.id !== batchId),
            },
          })
          setItems(
            items
              .map((item) => ({ ...item, qty: item.qty - (batch.tickets[item.productId] ?? 0) }))
              .filter((item) => item.qty > 0),
          )
        },
        confirmLine: (id, staticQr = false) => {
          const line = lineOf(id)
          const lines = get().payment?.lines ?? []
          if (line?.status !== 'EDIT' || lineError(line, lines, cartTotal(get().items))) return
          const at = new Date().toISOString()
          if (line.method === 'cash') {
            patchLine(id, { status: 'OK', at })
            seal()
          } else {
            patchLine(id, {
              status: 'WAIT',
              at,
              given: line.amount,
              staticQr: line.method === 'qr' && staticQr,
            })
          }
        },
        editLine: (id) => {
          if (lineOf(id)?.status === 'WAIT') patchLine(id, { status: 'EDIT', at: null })
        },
        settleLine: (id, result) => {
          const line = lineOf(id)
          if (line?.status !== 'WAIT') return
          const at = new Date().toISOString()
          patchLine(id, { ...result, status: 'OK', at })
          seal()
          if (line.method === 'qr') {
            showPaidNotice({
              amount: line.amount,
              byBank: !result.pendingReconcile,
              at,
            })
          }
        },

        finalize: () => {
          const { items, payment, exchange } = get()
          if (!payment || payment.orderId || !isFullyPaid(payment.lines, cartTotal(items))) return
          const { employee } = useSessionStore.getState()
          const shift = useShiftStore.getState().current
          const counter = getCounter(shift?.counterId ?? null)
          if (!employee || !shift || !counter) return
          const lines = payment.lines.filter((line) => line.status === 'OK')
          const order = useOrderStore.getState().recordSale({
            paymentId: payment.id,
            items,
            exchange,
            shift,
            counter,
            cashier: employee,
            tenders: lines.map((line) => ({
              method: line.method,
              amount: line.amount,
              given: line.given,
              at: line.at ?? new Date().toISOString(),
              staticQr: line.staticQr,
              pendingReconcile: line.pendingReconcile,
              ...(line.approvalCode ? { approvalCode: line.approvalCode } : {}),
            })),
          })
          set({ payment: { ...payment, lines, orderId: order.id }, priceChanged: false })
        },

        startExchange: (exchange) => set({ ...empty, exchange }),
        cancelOrder: () => {
          const paid = get().payment?.lines.filter((line) => line.status === 'OK') ?? []
          if (paid.length) {
            audit('Hủy đơn đã thu tiền', `Đã trả khách ${paid.map(describe).join(', ')}`)
          }
          set(empty)
        },
        reset: () => set(empty),
      }
    },
    { name: 'dsp.sell', storage: localJson() },
  ),
)
