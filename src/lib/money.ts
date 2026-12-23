const group = (value: number) =>
  String(Math.abs(Math.round(value))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** 160000 -> "160.000" */
export const formatNumber = (value: number) => (value < 0 ? '-' : '') + group(value)

/** 160000 -> "160.000đ" */
export const formatMoney = (value: number) => formatNumber(value) + 'đ'

/** Lấy phần số của chuỗi nhập, tối đa 9 chữ số */
export const parseMoney = (text: string) => Number(text.replace(/\D/g, '').slice(0, 9) || 0)

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']
const UNITS = ['', 'nghìn', 'triệu', 'tỷ']

function readTriple(value: number, full: boolean) {
  const hundreds = Math.floor(value / 100)
  const tens = Math.floor((value % 100) / 10)
  const ones = value % 10
  const words: string[] = []
  if (hundreds > 0 || full) words.push(DIGITS[hundreds], 'trăm')
  if (tens > 1) words.push(DIGITS[tens], 'mươi')
  else if (tens === 1) words.push('mười')
  else if (ones > 0 && words.length > 0) words.push('lẻ')
  if (ones > 0) {
    if (ones === 1 && tens > 1) words.push('mốt')
    else if (ones === 5 && tens > 0) words.push('lăm')
    else words.push(DIGITS[ones])
  }
  return words.join(' ')
}

/** 300000 -> "Ba trăm nghìn đồng" */
export function moneyInWords(value: number) {
  let rest = Math.abs(Math.round(value))
  if (rest === 0) return 'Không đồng'
  const groups: number[] = []
  while (rest > 0) {
    groups.push(rest % 1000)
    rest = Math.floor(rest / 1000)
  }
  const words: string[] = []
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue
    words.push(readTriple(groups[i], i < groups.length - 1))
    if (UNITS[i]) words.push(UNITS[i])
  }
  const text = (value < 0 ? 'âm ' : '') + words.join(' ')
  return text.charAt(0).toUpperCase() + text.slice(1) + ' đồng'
}
