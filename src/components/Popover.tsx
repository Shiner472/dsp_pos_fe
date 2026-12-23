import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

interface PopoverProps {
  icon: IconName
  label: string
  tone?: 'ok' | 'warn' | 'error'
  badge?: number | string
  children: (close: () => void) => ReactNode
}

const tones = {
  ok: 'bg-white text-brand',
  warn: 'bg-amber-100 text-amber-800',
  error: 'bg-rose-100 text-danger',
}

/** Nút icon trên header kèm bảng thả xuống */
export function Popover({ icon, label, tone = 'ok', badge, children }: PopoverProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) =>
      !root.current?.contains(event.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [open])
  return (
    <div ref={root} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={label}
        aria-expanded={open}
        title={label}
        className={`relative flex size-11 items-center justify-center rounded-xl ${tones[tone]}`}
      >
        <Icon name={icon} className="size-[22px]" />
        {!!badge && (
          <span className="absolute -top-1.5 -right-1 min-w-5 rounded-full bg-warn px-1 text-center text-[11px] leading-5 font-extrabold text-brand-deep">
            {badge}
          </span>
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={label}
          className="absolute top-[52px] right-0 z-40 max-h-[620px] w-[340px] animate-pop overflow-y-auto rounded-2xl border border-line bg-white p-4 text-ink shadow-2xl"
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}
