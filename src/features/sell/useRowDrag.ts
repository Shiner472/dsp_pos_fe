import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'

const MOVE_PX = 6

interface RowDrag {
  id: string
  from: number
  to: number
  dy: number
  /** Khoảng các dòng khác phải nhường */
  shift: number
}

/** Kéo dọc cả dòng để đổi thứ tự; các dòng khác trượt nhường chỗ. Mỗi dòng có data-row-id. */
export function useRowDrag(ids: string[], onMove: (id: string, target: string) => void) {
  const press = useRef<{ id: string; startY: number; rows: DOMRect[] } | null>(null)
  const dragged = useRef(false)
  const [drag, setDrag] = useState<RowDrag | null>(null)

  const end = () => {
    press.current = null
    setDrag(null)
  }
  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const row = (event.target as Element).closest<HTMLElement>('[data-row-id]')
      if (event.button !== 0 || !event.isPrimary || !row?.dataset.rowId) return
      dragged.current = false
      press.current = {
        id: row.dataset.rowId,
        startY: event.clientY,
        rows: [...event.currentTarget.querySelectorAll('[data-row-id]')].map((item) =>
          item.getBoundingClientRect(),
        ),
      }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const current = press.current
      if (!current) return
      const { rows, id, startY } = current
      const moved = event.clientY - startY
      if (!drag) {
        if (Math.abs(moved) < MOVE_PX) return
        dragged.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      const from = ids.indexOf(id)
      const row = rows[from]
      const slack = row.height * 0.3
      const dy = Math.max(
        rows[0].top - row.top - slack,
        Math.min(rows[rows.length - 1].bottom - row.bottom + slack, moved),
      )
      const center = row.top + row.height / 2 + dy
      const middle = (rect: DOMRect) => rect.top + rect.height / 2
      const to =
        dy > 0
          ? rows.findLastIndex((rect, index) => index === from || (index > from && center > middle(rect)))
          : rows.findIndex((rect, index) => index === from || (index < from && center < middle(rect)))
      const gap = rows.length > 1 ? rows[1].top - rows[0].bottom : 0
      setDrag({ id, from, to, dy, shift: row.height + gap })
    },
    onPointerUp: () => {
      if (drag && drag.to !== drag.from) onMove(drag.id, ids[drag.to])
      end()
    },
    onPointerCancel: end,
    onClickCapture: (event: MouseEvent) => {
      if (dragged.current) event.stopPropagation()
      dragged.current = false
    },
    onContextMenu: (event: MouseEvent) => event.preventDefault(),
  }

  const offsetOf = (id: string) => {
    if (!drag) return 0
    if (drag.id === id) return drag.dy
    const index = ids.indexOf(id)
    if (index > drag.from && index <= drag.to) return -drag.shift
    if (index < drag.from && index >= drag.to) return drag.shift
    return 0
  }
  return { dragging: drag?.id ?? null, offsetOf, handlers }
}
