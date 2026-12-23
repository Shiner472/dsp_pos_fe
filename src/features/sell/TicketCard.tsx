import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { formatNumber } from '../../lib/money'
import type { Product } from '../../types'

const MAX_FONT = 16
const MIN_FONT = 12
/** Tên từ 3 dòng trở lên mới chạm tới nhãn ×n */
const LONG_NAME = 24

/** Trạng thái của thẻ khi đang sắp xếp vị trí */
export interface CardArrange {
  state: 'idle' | 'picked' | 'over' | 'dragging'
  dx: number
  dy: number
}

const ARRANGE_STYLES: Record<CardArrange['state'], string> = {
  idle: 'outline-2 -outline-offset-3 outline-dashed outline-slate-400',
  picked: 'outline-3 outline-offset-1 outline-focus',
  over: 'outline-3 outline-offset-1 outline-brand',
  dragging: 'opacity-90 shadow-2xl',
}

interface TicketCardProps {
  product: Product
  color: string
  qty: number
  disabled: boolean
  /** Chỉ có giá trị khi đang sắp xếp */
  arrange?: CardArrange
  onTap: () => void
}

export function TicketCard({
  product,
  color,
  qty,
  disabled,
  arrange,
  onTap,
}: TicketCardProps) {
  const hasBadge = qty > 0
  const box = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLSpanElement>(null)

  // Tên vé luôn hiện đủ: dài quá thì giảm cỡ chữ
  useLayoutEffect(() => {
    const container = box.current
    const text = title.current
    if (!container || !text) return
    const fit = () => {
      let size = MAX_FONT
      text.style.fontSize = `${size}px`
      while (
        size > MIN_FONT &&
        (text.offsetHeight > container.clientHeight || text.scrollWidth > container.clientWidth)
      ) {
        size -= 1
        text.style.fontSize = `${size}px`
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(container)
    void document.fonts.ready.then(fit)
    return () => observer.disconnect()
  }, [product.name, hasBadge])

  const dragging = arrange?.state === 'dragging'
  return (
    <div
      data-card-id={product.id}
      style={dragging ? { transform: `translate(${arrange.dx}px, ${arrange.dy}px)` } : undefined}
      className={`relative ${dragging ? 'pointer-events-none z-10' : ''}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onTap}
        style={{ '--cat': color } as CSSProperties}
        className={`flex h-[112px] w-full flex-col overflow-hidden rounded-xl border-l-6 border-(--cat) py-1.5 pr-1.5 pl-1.5 text-left transition-transform active:scale-[0.98] disabled:opacity-55 ${
          qty > 0
            ? 'bg-[color-mix(in_srgb,var(--cat)_16%,white)] shadow-[inset_-2px_0_var(--cat),inset_0_2px_var(--cat),inset_0_-2px_var(--cat)]'
            : 'bg-[color-mix(in_srgb,var(--cat)_7%,white)] shadow-[inset_-1px_0_color-mix(in_srgb,var(--cat)_25%,white),inset_0_1px_color-mix(in_srgb,var(--cat)_25%,white),inset_0_-1px_color-mix(in_srgb,var(--cat)_25%,white)]'
        } ${arrange ? `cursor-grab touch-pan-y active:scale-100 ${ARRANGE_STYLES[arrange.state]}` : ''}`}
      >
        <div ref={box} className="flex min-h-0 w-full flex-1 items-center">
          <span ref={title} className="block w-full leading-[1.12] font-bold">
            {/* Chừa góc phải để nhãn ×n không đè lên tên dài */}
            {hasBadge && product.name.length > LONG_NAME && (
              <span className="float-right h-3.5 w-6" />
            )}
            {product.name}
          </span>
        </div>
        <span className="w-full shrink-0 text-right text-[20px] leading-[1.1] font-extrabold tabular-nums">
          {formatNumber(product.price)}
        </span>
      </button>
      {hasBadge && (
        <span
          className="absolute top-0 right-0 rounded-tr-xl rounded-bl-xl px-1.5 text-[13px] font-extrabold text-white"
          style={{ background: color }}
        >
          ×{qty}
        </span>
      )}
    </div>
  )
}
