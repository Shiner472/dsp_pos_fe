import type { CartItem, Ticket } from '../types'

/** P + máy (3 số) + yyMMdd + số thứ tự trong ngày (5 số) + số kiểm tra (máy × stt) % 10 */
export const ticketCode = (terminalNo: number, ymd: string, seq: number) =>
  `P${String(terminalNo).padStart(3, '0')}${ymd}${String(seq).padStart(5, '0')}${(terminalNo * seq) % 10}`

export function createTickets(
  items: Pick<CartItem, 'name' | 'price' | 'qty'>[],
  terminalNo: number,
  ymd: string,
  firstSeq: number,
): Ticket[] {
  let seq = firstSeq
  return items.flatMap((item) =>
    Array.from({ length: item.qty }, () => ({
      code: ticketCode(terminalNo, ymd, seq++),
      name: item.name,
      price: item.price,
    })),
  )
}
