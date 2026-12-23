import { formatNumber, parseMoney } from '../lib/money'
import { useTerminalStore } from '../stores/terminal'

interface MoneyInputProps {
  value: number
  onChange: (value: number) => void
  label: string
  placeholder?: string
  className?: string
  invalid?: boolean
  /** num: ô đếm số lượng, bàn phím ảo không có phím 000 */
  keyboard?: 'money' | 'num'
}

export function MoneyInput({
  value,
  onChange,
  label,
  placeholder = '0',
  className = '',
  invalid = false,
  keyboard = 'money',
}: MoneyInputProps) {
  const touch = useTerminalStore((state) => state.touchKeyboard)
  return (
    <input
      type="text"
      inputMode={touch ? 'none' : 'numeric'}
      autoComplete="off"
      data-kb={keyboard}
      aria-label={label}
      aria-invalid={invalid}
      placeholder={placeholder}
      value={value ? formatNumber(value) : ''}
      onChange={(event) => onChange(parseMoney(event.target.value))}
      onFocus={(event) => event.target.select()}
      className={`field text-right font-extrabold tabular-nums ${invalid ? 'border-danger' : ''} ${className}`}
    />
  )
}
