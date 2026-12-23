import { useTerminalStore } from '../stores/terminal'

interface TextInputProps {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  className?: string
  maxLength?: number
  /** code: mã đơn, mã vé; không gõ Telex */
  mode?: 'text' | 'code'
  onEnter?: () => void
}

export function TextInput({
  value,
  onChange,
  label,
  placeholder,
  className = '',
  maxLength = 200,
  mode = 'text',
  onEnter,
}: TextInputProps) {
  const touch = useTerminalStore((state) => state.touchKeyboard)
  return (
    <input
      type="text"
      inputMode={touch ? 'none' : 'text'}
      autoComplete="off"
      data-kb={mode}
      aria-label={label}
      placeholder={placeholder}
      value={value}
      maxLength={maxLength}
      onChange={(event) => onChange(event.target.value.slice(0, maxLength))}
      onKeyDown={(event) => event.key === 'Enter' && onEnter?.()}
      className={`field ${className}`}
    />
  )
}
