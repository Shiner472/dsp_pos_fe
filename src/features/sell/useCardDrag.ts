import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'

const MOVE_PX = 8
/** Cảm ứng: giữ một lúc mới kéo, vuốt nhanh vẫn cuộn được danh sách */
const HOLD_MS = 300
const EDGE_PX = 48
const SCROLL_STEP = 10

interface Press {
  id: string
  pointerId: number
  touch: boolean
  startX: number
  startY: number
  startScroll: number
  x: number
  y: number
  active: boolean
  hold?: ReturnType<typeof setTimeout>
  frame: number
}

export interface CardDrag {
  id: string
  dx: number
  dy: number
  over: string | null
}

const cardOf = (target: Element | null | undefined) =>
  target?.closest<HTMLElement>('[data-card-id]') ?? null

/** Kéo cả thẻ rồi thả lên thẻ khác. Gắn handlers vào khung cuộn chứa các thẻ data-card-id. */
export function useCardDrag(enabled: boolean, onDrop: (id: string, target: string) => void) {
  const grid = useRef<HTMLElement>(null)
  const press = useRef<Press | null>(null)
  const dragged = useRef(false)
  const [drag, setDrag] = useState<CardDrag | null>(null)

  const release = () => {
    const current = press.current
    if (current) {
      clearTimeout(current.hold)
      cancelAnimationFrame(current.frame)
    }
    press.current = null
    setDrag(null)
  }

  const follow = () => {
    const current = press.current
    if (!current || !grid.current) return
    const over = cardOf(document.elementFromPoint(current.x, current.y))?.dataset.cardId ?? null
    setDrag({
      id: current.id,
      dx: current.x - current.startX,
      dy: current.y - current.startY + grid.current.scrollTop - current.startScroll,
      over: over === current.id ? null : over,
    })
  }

  /** Kéo sát mép trên hoặc dưới thì danh sách tự cuộn */
  const autoScroll = () => {
    const current = press.current
    const box = grid.current
    if (!current || !box) return
    const { top, bottom } = box.getBoundingClientRect()
    const step =
      current.y < top + EDGE_PX ? -SCROLL_STEP : current.y > bottom - EDGE_PX ? SCROLL_STEP : 0
    if (step) {
      const before = box.scrollTop
      box.scrollTop += step
      if (box.scrollTop !== before) follow()
    }
    current.frame = requestAnimationFrame(autoScroll)
  }

  const begin = () => {
    const current = press.current
    if (!current || current.active) return
    current.active = true
    dragged.current = true
    grid.current?.setPointerCapture(current.pointerId)
    follow()
    current.frame = requestAnimationFrame(autoScroll)
  }

  useEffect(() => {
    const box = grid.current
    if (!enabled || !box) return
    // Đang kéo thì không cho trình duyệt cuộn trang theo ngón tay
    const block = (event: TouchEvent) => press.current?.active && event.preventDefault()
    box.addEventListener('touchmove', block, { passive: false })
    return () => box.removeEventListener('touchmove', block)
  }, [enabled])

  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      const card = cardOf(event.target as Element)
      if (event.button !== 0 || !event.isPrimary || !card?.dataset.cardId || !grid.current) return
      release()
      dragged.current = false
      const touch = event.pointerType === 'touch'
      press.current = {
        id: card.dataset.cardId,
        pointerId: event.pointerId,
        touch,
        startX: event.clientX,
        startY: event.clientY,
        startScroll: grid.current.scrollTop,
        x: event.clientX,
        y: event.clientY,
        active: false,
        hold: touch ? setTimeout(begin, HOLD_MS) : undefined,
        frame: 0,
      }
    },
    onPointerMove: (event: PointerEvent) => {
      const current = press.current
      if (!current || event.pointerId !== current.pointerId) return
      current.x = event.clientX
      current.y = event.clientY
      if (current.active) follow()
      else if (Math.hypot(current.x - current.startX, current.y - current.startY) >= MOVE_PX) {
        if (current.touch) release()
        else begin()
      }
    },
    onPointerUp: () => {
      const target = drag?.over
      if (press.current?.active && target) onDrop(press.current.id, target)
      release()
    },
    onPointerCancel: release,
    // Thả tay sau khi kéo không tính là chạm thẻ
    onClickCapture: (event: MouseEvent) => {
      if (dragged.current) event.stopPropagation()
      dragged.current = false
    },
    onContextMenu: (event: MouseEvent) => event.preventDefault(),
  }
  return { grid, drag, handlers: enabled ? handlers : {} }
}

const rectOf = (id: string) =>
  document.querySelector(`[data-card-id="${CSS.escape(id)}"]`)?.getBoundingClientRect()

/** Đổi chỗ xong thì hai thẻ trượt từ vị trí cũ sang vị trí mới */
export function animateSwap(ids: string[], change: () => void) {
  const before = ids.map(rectOf)
  change()
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  requestAnimationFrame(() =>
    ids.forEach((id, index) => {
      const from = before[index]
      const to = rectOf(id)
      if (!from || !to) return
      document.querySelector(`[data-card-id="${CSS.escape(id)}"]`)?.animate(
        [
          { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`, zIndex: 3 },
          { transform: 'none', zIndex: 3 },
        ],
        { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' },
      )
    }),
  )
}
