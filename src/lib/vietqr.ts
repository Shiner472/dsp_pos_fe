export interface VietQrInput {
  bankBin: string
  accountNo: string
  /** Bỏ trống với QR tĩnh: khách tự nhập số tiền */
  amount?: number
  content?: string
}

const field = (id: string, value: string) => id + String(value.length).padStart(2, '0') + value

/** CRC-16/CCITT-FALSE theo chuẩn EMVCo */
export function crc16(text: string) {
  let crc = 0xffff
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Chuỗi VietQR chuyển khoản nhanh đến tài khoản (NAPAS 247) */
export function buildVietQr({ bankBin, accountNo, amount, content }: VietQrInput) {
  const account = field('00', bankBin) + field('01', accountNo)
  const merchant = field('00', 'A000000727') + field('01', account) + field('02', 'QRIBFTTA')
  const body =
    field('00', '01') +
    field('01', amount ? '12' : '11') +
    field('38', merchant) +
    field('53', '704') +
    (amount ? field('54', String(amount)) : '') +
    field('58', 'VN') +
    (content ? field('62', field('08', content)) : '') +
    '6304'
  return body + crc16(body)
}
