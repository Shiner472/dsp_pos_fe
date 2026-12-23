import { Icon } from '../../components/Icon'
import type { Category } from '../../types'
import { useRowDrag } from './useRowDrag'

interface CategoryRailProps {
  categories: (Category & { count: number })[]
  total: number
  selected: string
  onSelect: (id: string) => void
  open: boolean
  onToggle: () => void
  arranging: boolean
  onArrange: () => void
  onReset: () => void
  onMove: (id: string, target: string) => void
}

export function CategoryRail({
  categories,
  total,
  selected,
  onSelect,
  open,
  onToggle,
  arranging,
  onArrange,
  onReset,
  onMove,
}: CategoryRailProps) {
  const drag = useRowDrag(
    categories.map((category) => category.id),
    onMove,
  )
  const items = [{ id: 'all', label: 'Tất cả', color: '', count: total }, ...categories]
  return (
    <aside
      className={`flex shrink-0 flex-col gap-1.5 border-r border-line bg-white p-1.5 ${
        open ? 'w-[180px]' : 'w-[68px]'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={open ? 'Thu gọn cột Loại vé' : 'Mở rộng cột Loại vé'}
        className="flex h-11 shrink-0 items-center justify-between rounded-xl px-2 text-brand"
      >
        {open && <span className="field-label">Loại vé</span>}
        <Icon name={open ? 'panelClose' : 'panelOpen'} className="mx-auto size-6 last:mr-0" />
      </button>
      <div
        {...(arranging ? drag.handlers : {})}
        className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto"
      >
        {items.map(({ id, label, color, count }) => {
          const active = selected === id
          const movable = arranging && id !== 'all'
          return (
            <div
              key={id}
              data-row-id={movable ? id : undefined}
              style={
                movable && drag.dragging
                  ? { transform: `translateY(${drag.offsetOf(id)}px)` }
                  : undefined
              }
              className={`relative shrink-0 ${movable ? 'touch-none' : ''} ${
                drag.dragging === id ? 'z-10' : drag.dragging ? 'transition-transform' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-pressed={active}
                aria-label={`${label}, ${count} loại vé`}
                className={`flex min-h-[52px] w-full items-center gap-2 rounded-xl border px-2 py-1 text-left ${
                  active ? 'border-brand bg-brand text-white' : 'border-line bg-slate-50'
                } ${
                  movable
                    ? drag.dragging === id
                      ? 'cursor-grabbing outline-3 -outline-offset-3 outline-focus shadow-2xl'
                      : 'cursor-grab outline-2 -outline-offset-4 outline-dashed outline-slate-400'
                    : arranging
                      ? 'opacity-70'
                      : ''
                } ${
                  open ? '' : 'flex-col justify-center gap-0.5!'
                }`}
              >
                {color ? (
                  <span
                    className="size-3.5 shrink-0 rounded-full ring-2 ring-white"
                    style={{ background: color }}
                  />
                ) : (
                  !open && <span className="text-[12px] leading-none font-bold">Tất cả</span>
                )}
                {open && (
                  <span
                    className={`min-w-0 flex-1 text-[14px] leading-tight font-bold ${movable ? 'pr-8' : ''}`}
                  >
                    {label}
                  </span>
                )}
                {!(movable && open) && (
                  <span
                    className={`rounded-full px-1.5 text-[13px] font-bold ${
                      active ? 'bg-white text-brand' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
              {movable && open && (
                <span className="pointer-events-none absolute inset-y-0 right-1 flex items-center text-slate-400">
                  <Icon name="grip" className="size-6" />
                </span>
              )}
            </div>
          )
        })}
      </div>
      {arranging && (
        <button
          type="button"
          onClick={onReset}
          aria-label="Đặt lại mặc định"
          className="btn btn-plain shrink-0 px-1 text-[14px]"
        >
          {open ? 'Đặt lại mặc định' : <Icon name="sync" />}
        </button>
      )}
      <button
        type="button"
        onClick={onArrange}
        aria-label={arranging ? 'Hoàn tất sắp xếp' : 'Sắp xếp vị trí'}
        className={`flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border text-[14px] font-bold ${
          arranging ? 'border-brand bg-brand text-white' : 'border-line bg-brand-soft text-brand'
        }`}
      >
        <Icon name={arranging ? 'check' : 'swap'} />
        {open && (arranging ? 'Hoàn tất' : 'Sắp xếp vị trí')}
      </button>
    </aside>
  )
}
