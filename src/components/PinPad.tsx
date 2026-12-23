import { useEffect, useEffectEvent, useId, useState } from 'react'
import { Icon } from './Icon'

interface PinPadProps {
  /** Trả về false nếu PIN không đúng */
  onSubmit: (pin: string) => Promise<boolean>
  disabled?: boolean
  size?: 'md' | 'lg'
}

/** Bàn phím rời chỉ gõ vào ô PIN mở sau cùng (ví dụ màn khóa đè lên hộp duyệt) */
const openPads: string[] = []

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']

export function PinPad({ onSubmit, disabled = false, size = 'md' }: PinPadProps) {
  const id = useId()
  const [pin, setPin] = useState('')
  const [wrong, setWrong] = useState(false)
  const [busy, setBusy] = useState(false)

  const press = async (key: string) => {
    if (disabled || busy) return
    const next = key === 'C' ? '' : key === '⌫' ? pin.slice(0, -1) : (pin + key).slice(0, 4)
    setWrong(false)
    setPin(next)
    if (next.length < 4) return
    setBusy(true)
    const ok = await onSubmit(next)
    setPin('')
    setWrong(!ok)
    setBusy(false)
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement || openPads.at(-1) !== id) return
    const key = event.key === 'Backspace' ? '⌫' : event.key === 'Delete' ? 'C' : event.key
    if (KEYS.includes(key)) void press(key)
  })
  useEffect(() => {
    const handler = (event: KeyboardEvent) => onKey(event)
    openPads.push(id)
    window.addEventListener('keydown', handler)
    return () => {
      openPads.splice(openPads.indexOf(id), 1)
      window.removeEventListener('keydown', handler)
    }
  }, [id])

  const keyHeight = size === 'lg' ? 'h-16 text-[26px]' : 'h-14 text-[22px]'
  return (
    <div>
      <div
        className={`grid grid-cols-4 gap-3 ${wrong ? 'animate-shake' : ''}`}
        role="status"
        aria-label={`Đã nhập ${pin.length} trên 4 số`}
      >
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`flex items-center justify-center rounded-xl border-2 bg-white ${
              size === 'lg' ? 'h-14' : 'h-12'
            } ${wrong ? 'border-pin-error' : i < pin.length ? 'border-brand' : 'border-line'}`}
          >
            {i < pin.length && <span className="size-3.5 rounded-full bg-brand" />}
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-brand/15 p-2">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => void press(key)}
            aria-label={key === 'C' ? 'Xóa hết' : key === '⌫' ? 'Xóa một số' : key}
            className={`flex items-center justify-center rounded-xl bg-white font-bold text-slate-700 shadow-sm active:bg-emerald-100 disabled:opacity-40 ${keyHeight}`}
          >
            {key === '⌫' ? <Icon name="backspace" className="size-6" /> : key}
          </button>
        ))}
      </div>
    </div>
  )
}
