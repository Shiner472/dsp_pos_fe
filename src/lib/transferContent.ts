/** Nội dung chuyển khoản, dùng để khớp báo có với dòng thanh toán */
export const transferContent = (paymentId: string, lineId: number) =>
  `DSP${paymentId.replace(/-/g, '').slice(0, 8).toUpperCase()}${lineId}`
