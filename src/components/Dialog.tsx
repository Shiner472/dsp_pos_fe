import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'

interface DialogProps {
  title: string
  subtitle?: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  width?: number
}

/** Chừa chỗ cho bàn phím ảo (--kb-h) nên ô nhập trong hộp thoại không bị che */
export function Dialog({ title, subtitle, onClose, children, footer, width = 480 }: DialogProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-deep/60 p-3"
      style={{ paddingBottom: 'calc(var(--kb-h, 0px) + 12px)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-full animate-pop flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        style={{ width, maxWidth: '100%' }}
      >
        <div className="flex shrink-0 items-start gap-3 px-5 pt-4 pb-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-[20px] leading-tight font-extrabold">{title}</h2>
            {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-4">{children}</div>
        {footer && <div className="flex shrink-0 gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
