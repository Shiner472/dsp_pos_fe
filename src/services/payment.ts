/* Thanh toán điện tử. Chưa có cổng ngân hàng: nhân viên tự xác nhận và khoản đó chờ đối soát. */
import { bankAccount } from '../data/payment'
import { buildVietQr } from '../lib/vietqr'

export const isBankConfigured = () => !!bankAccount.bankBin && !!bankAccount.accountNo

/** Chuỗi để vẽ mã QR; null khi chưa cấu hình tài khoản nhận tiền */
export function qrPayload(amount: number, content: string, isStatic: boolean) {
  if (!isBankConfigured()) return null
  const { bankBin, accountNo } = bankAccount
  return isStatic
    ? buildVietQr({ bankBin, accountNo })
    : buildVietQr({ bankBin, accountNo, amount, content })
}

/**
 * Đăng ký nhận báo có từ ngân hàng. Trả về hàm hủy, hoặc null khi chưa có cổng.
 * Khi có API: nối SSE/WebSocket ở đây rồi gọi `onPaid`; dòng thanh toán sẽ tự hoàn tất.
 */
export type WatchTransfer = (content: string, amount: number, onPaid: () => void) => () => void
export const watchTransfer: WatchTransfer | null = null as WatchTransfer | null
