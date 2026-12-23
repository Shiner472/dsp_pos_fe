import type { Ticket } from '../types'

/**
 * Nội dung mã QR in trên vé. Theo thiết kế, mã phải bắt đầu bằng "DS1:" và ký Ed25519 bằng khóa
 * do POS server cấp. Chưa có khóa nên tạm in số vé; cổng soát vé chưa xác thực được mã này.
 */
export const ticketQrValue = (ticket: Ticket) => ticket.code

/** Mã các vé đã quét ở cổng (không được hoàn, đổi, in lại). Chưa có API nên trả rỗng. */
export async function fetchScannedCodes(codes: string[]): Promise<Set<string>> {
  void codes
  return new Set()
}
