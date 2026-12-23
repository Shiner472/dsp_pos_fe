import { useRef, useState, type PointerEvent } from 'react'

const TRIGGER = 90

/** Vuốt trái để xóa dòng; vẫn cuộn dọc bình thường */
export function useSwipeLeft(onSwipe: () => void, enabled = true) {
  const start = useRef<{ x: number; y: number; active: boolean } | null>(null)
  const [offset, setOffset] = useState(0)

  const end = () => {
    if (start.current?.active && offset < -TRIGGER) onSwipe()
    start.current = null
    setOffset(0)
  }
  return {
    offset,
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        if (enabled && event.button === 0) {
          start.current = { x: event.clientX, y: event.clientY, active: false }
        }
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const from = start.current
        if (!from) return
        const dx = event.clientX - from.x
        const dy = event.clientY - from.y
        if (!from.active) {
          if (Math.abs(dy) > 10) start.current = null
          else if (dx < -10) {
            from.active = true
            event.currentTarget.setPointerCapture(event.pointerId)
          }
        }
        if (from.active) setOffset(Math.min(0, dx))
      },
      onPointerUp: end,
      onPointerCancel: () => {
        start.current = null
        setOffset(0)
      },
    },
  }
}
