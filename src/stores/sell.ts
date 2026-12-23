import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  addLine,
  allocatedAmount,
  cartTotal,
  createLine,
  isFullyPaid,
  lineError,
  paidAmount,
  rebalance,
  refundCash,
} from '../lib/payment'
import { formatMoney } from '../lib/money'
import { newId } from '../lib/id'
import { getCounter } from '../services/catalog'
import type { CartItem, ExchangeDraft, PaymentLine, Product } from '../types'
import { audit } from './audit'
import { useOrderStore } from './orders'
import { useSessionStore } from './session'
import { useShiftStore } from './shift'
import { localJson } from './storage'

interface Payment {
  /** Khóa chống ghi trùng đơn */
  id: string
  lines: PaymentLine[]
  /** Có giá trị khi đã thu đủ và đơn đã được ghi */
  orderId: string | null
}

interface SellState {
  items: CartItem[]
  payment: Payment | null
  exchange: ExchangeDraft | null
  priceChanged: boolean
  /** Đang mở khóa giỏ để thêm, đổi vé khi đã thu một phần tiền */
  adjusting: boolean
  startAdjust: () => void
  /** Đóng sửa vé; phần thu dư (chỉ tiền mặt) coi như đã trả lại khách */
  endAdjust: () => void
  addProduct: (product: Product) => void
  setQty: (productId: string, qty: number) => void
  overridePrice: (productId: string, price: number) => void
  /** Bảng giá mới: tính lại giỏ, trừ dòng đã sửa giá tay và đơn đang thanh toán */
  applyPrices: (products: Product[]) => void
  dismissPriceChange: () => void
  pay: () => void
  updateLine: (id: number, patch: Partial<PaymentLine>) => void
  removeLine: (id: number) => void
  /** Tiền mặt sang OK ngay, hình thức khác sang WAIT */
  confirmLine: (id: number, staticQr?: boolean) => void
  editLine: (id: number) => void
  settleLine: (id: number, result: Pick<PaymentLine, 'pendingReconcile' | 'approvalCode'>) => void
  /** Ghi đơn khi bấm Hoàn tất & In vé và đã thu đủ. Gọi lặp vẫn chỉ ra một đơn. */
  finalize: () => void
  startExchange: (exchange: ExchangeDraft) => void
  reset: () => void
}
import { showPaidNotice, toast } from './ui'

const empty = { items: [], payment: null, exchange: null, priceChanged: false, adjusting: false }

/** Đang chờ khách trả thì khóa giỏ; đã thu tiền thì phải bấm Thêm / Đổi vé mới sửa được */
export const isCartLocked = (state: Pick<SellState, 'payment' | 'adjusting'>) =>
  !!state.payment &&
  (state.payment.orderId !== null ||
    state.payment.lines.some((line) => line.status === 'WAIT') ||
    (!state.adjusting && state.payment.lines.some((line) => line.status === 'OK')))

export const hasPaidLine = (state: Pick<SellState, 'payment'>) =>
  !!state.payment?.lines.some((line) => line.status === 'OK')

export const useSellStore = create<SellState>()(
  persist(
    (set, get) => {
      const setItems = (items: CartItem[]) => {
        const { payment } = get()
        const total = cartTotal(items)
        const paid = payment?.lines.filter((line) => line.status === 'OK') ?? []
        // Tiền đã vào ngân hàng không trả lại bằng tiền mặt tại quầy
        const banked = allocatedAmount(paid.filter((line) => line.method !== 'cash'))
        if (total < banked) {
          toast(`Đã thu ${formatMoney(banked)} qua VietQR/Thẻ, đơn không được thấp hơn`, 'error')
          return
        }
        if (!payment || (!items.length && !paid.length)) {
          set({ items, payment: null })
          return
        }
        // Dòng chưa thu không còn gì để thu thì bỏ
        const lines = rebalance(payment.lines, total).filter(
          (line) => line.status === 'OK' || line.amount > 0 || line.amountEdited,
        )
        set({ items, payment: lines.length ? { ...payment, lines } : null })
      }
      const setLines = (map: (lines: PaymentLine[]) => PaymentLine[]) =>
        set(({ payment }) => {
          if (!payment || payment.orderId) return {}
          const lines = map(payment.lines)
          return { payment: lines.length ? { ...payment, lines } : null }
        })
      const patchLine = (id: number, patch: Partial<PaymentLine>) =>
        setLines((lines) => lines.map((line) => (line.id === id ? { ...line, ...patch } : line)))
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
        startAdjust: () => set({ adjusting: true }),
        endAdjust: () => {
          const { items, payment } = get()
          if (!payment) return set({ adjusting: false })
          const excess = paidAmount(payment.lines) - cartTotal(items)
          if (excess <= 0) return set({ adjusting: false })
          audit('Trả lại tiền khi sửa vé', `Trả khách ${formatMoney(excess)} tiền mặt`)
          const lines = refundCash(payment.lines, excess)
          set({
            adjusting: false,
            payment: items.length && lines.length ? { ...payment, lines } : null,
          })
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
          if (lineOf(id)?.status !== 'OK') setLines((lines) => lines.filter((l) => l.id !== id))
        },
        confirmLine: (id, staticQr = false) => {
          const line = lineOf(id)
          const lines = get().payment?.lines ?? []
          if (line?.status !== 'EDIT' || lineError(line, lines, cartTotal(get().items))) return
          const at = new Date().toISOString()
          set({ adjusting: false })
          if (line.method === 'cash') patchLine(id, { status: 'OK', at })
          else {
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
        reset: () => set(empty),
      }
    },
    { name: 'dsp.sell', storage: localJson() },
  ),
)
