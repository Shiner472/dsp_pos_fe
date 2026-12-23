import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { newId } from '../lib/id'
import { cartTotal } from '../lib/payment'
import { allocateRefund, childrenOf } from '../lib/refund'
import { createTickets } from '../lib/tickets'
import { shortDateKey } from '../lib/time'
import type {
  CartItem,
  Counter,
  ExchangeDraft,
  Order,
  Shift,
  StaffRef,
  SyncRecord,
  Tender,
  Ticket,
} from '../types'
import { localJson } from './storage'

export interface SaleInput {
  paymentId: string
  items: CartItem[]
  tenders: Tender[]
  exchange: ExchangeDraft | null
  shift: Shift
  counter: Counter
  cashier: StaffRef
}

export interface RefundInput {
  order: Order
  tickets: Ticket[]
  reason: string
  approver: StaffRef
  shift: Shift
  cashier: StaffRef
}

interface OrderState {
  orders: Order[]
  /** Số lần đã in lại của từng vé */
  reprints: Record<string, number>
  /** Số thứ tự cuối cùng đã cấp, khóa là "loại|máy|ngày" */
  sequences: Record<string, number>
  queue: SyncRecord[]
  recordSale: (input: SaleInput) => Order
  recordRefund: (input: RefundInput) => Order
  countReprints: (codes: string[]) => void
  enqueue: (type: SyncRecord['type'], refId: string) => void
  holdRecord: (id: string) => void
  removeRecord: (id: string) => void
}

const toSync = (type: SyncRecord['type'], refId: string): SyncRecord => ({
  id: newId(),
  type,
  refId,
  createdAt: new Date().toISOString(),
  status: 'queued',
})

const staffRef = ({ code, name }: StaffRef): StaffRef => ({ code, name })

function buildRefund(orders: Order[], input: RefundInput, createdAt: string): Order {
  const { order, tickets, reason, approver, shift, cashier } = input
  const amount = tickets.reduce((sum, ticket) => sum + ticket.price, 0)
  const lines = new Map<string, Order['lines'][number]>()
  for (const ticket of tickets) {
    const key = `${ticket.name}|${ticket.price}`
    const line = lines.get(key)
    if (line) line.qty += 1
    else {
      const source = order.lines.find((l) => l.name === ticket.name && l.price === ticket.price)
      lines.set(key, {
        productId: source?.productId ?? '',
        name: ticket.name,
        price: ticket.price,
        listPrice: source?.listPrice ?? ticket.price,
        qty: 1,
      })
    }
  }
  return {
    id: `${order.id}/${childrenOf(orders, order.id).length + 1}`,
    kind: 'REFUND',
    parentId: order.id,
    paymentId: null,
    shiftId: shift.id,
    counterId: shift.counterId,
    createdAt,
    cashier: staffRef(cashier),
    approver: staffRef(approver),
    reason,
    lines: [...lines.values()],
    tickets,
    total: -amount,
    tenders: allocateRefund(order, orders, amount).map((tender) => ({
      ...tender,
      amount: tender.amount === 0 ? 0 : -tender.amount,
      given: tender.amount === 0 ? 0 : -tender.amount,
      at: createdAt,
    })),
  }
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: [],
      reprints: {},
      sequences: {},
      queue: [],

      recordSale: (input) => {
        const state = get()
        const existing = state.orders.find((order) => order.paymentId === input.paymentId)
        if (existing) return existing

        const { items, tenders, exchange, shift, counter, cashier } = input
        const createdAt = new Date().toISOString()
        const ymd = shortDateKey(createdAt)
        const orderKey = `order|${counter.terminalNo}|${ymd}`
        const ticketKey = `ticket|${counter.terminalNo}|${ymd}`
        const orderSeq = (state.sequences[orderKey] ?? 0) + (exchange ? 0 : 1)
        const lastTicket = state.sequences[ticketKey] ?? 0
        const tickets = createTickets(items, counter.terminalNo, ymd, lastTicket + 1)
        const added: Order[] = []

        // Đổi vé: bill hoàn chỉ được ghi cùng lúc với bill bổ sung
        const parent = exchange && state.orders.find((order) => order.id === exchange.parentId)
        if (exchange && parent) {
          added.push(
            buildRefund(
              state.orders,
              {
                order: parent,
                tickets: exchange.tickets,
                reason: 'Đổi vé',
                approver: exchange.approver,
                shift,
                cashier,
              },
              createdAt,
            ),
          )
        }
        const order: Order = {
          id: parent
            ? `${parent.id}/${childrenOf(state.orders, parent.id).length + 2}`
            : `${counter.id.replace(/\W/g, '')}-${ymd}-${String(orderSeq).padStart(4, '0')}`,
          kind: parent ? 'SUPPLEMENT' : 'SALE',
          parentId: parent?.id ?? null,
          paymentId: input.paymentId,
          shiftId: shift.id,
          counterId: counter.id,
          createdAt,
          cashier: staffRef(cashier),
          approver: exchange ? staffRef(exchange.approver) : null,
          reason: parent ? 'Đổi vé' : '',
          lines: items.map(({ productId, name, price, listPrice, qty }) => ({
            productId,
            name,
            price,
            listPrice,
            qty,
          })),
          tickets,
          total: cartTotal(items),
          tenders,
        }
        added.push(order)
        // Đơn, số thứ tự và hàng đợi được lưu trong cùng một lần ghi
        set({
          orders: [...state.orders, ...added],
          sequences: {
            ...state.sequences,
            [orderKey]: orderSeq,
            [ticketKey]: lastTicket + tickets.length,
          },
          queue: [...state.queue, ...added.map((item) => toSync('order', item.id))],
        })
        return order
      },

      recordRefund: (input) => {
        const refund = buildRefund(get().orders, input, new Date().toISOString())
        set((state) => ({
          orders: [...state.orders, refund],
          queue: [...state.queue, toSync('order', refund.id)],
        }))
        return refund
      },

      countReprints: (codes) =>
        set((state) => {
          const reprints = { ...state.reprints }
          for (const code of codes) reprints[code] = (reprints[code] ?? 0) + 1
          return { reprints }
        }),

      enqueue: (type, refId) =>
        set((state) => ({ queue: [...state.queue, toSync(type, refId)] })),
      holdRecord: (id) =>
        set((state) => ({
          queue: state.queue.map((r) => (r.id === id ? { ...r, status: 'held' as const } : r)),
        })),
      removeRecord: (id) =>
        set((state) => ({ queue: state.queue.filter((record) => record.id !== id) })),
    }),
    { name: 'dsp.orders', storage: localJson() },
  ),
)
