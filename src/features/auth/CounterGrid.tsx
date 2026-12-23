import { listCounters, listOccupiedCounterIds, listZones } from '../../services/catalog'

interface CounterGridProps {
  value: string | null
  onPick: (counterId: string) => void
  disabled?: boolean
}

export function CounterGrid({ value, onPick, disabled = false }: CounterGridProps) {
  const counters = listCounters()
  const occupied = listOccupiedCounterIds()
  return (
    <div className="flex flex-col gap-4">
      {listZones().map((zone) => (
        <section key={zone.id}>
          <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-bold tracking-wide text-muted uppercase">
            <span className="size-2.5 rounded-sm" style={{ background: zone.color }} />
            {zone.name}
          </h3>
          <div className="grid grid-cols-4 gap-2.5">
            {counters
              .filter((counter) => counter.zoneId === zone.id)
              .map((counter) => {
                const picked = counter.id === value
                // Quầy máy này đang chọn thì không tính là có người khác
                const busy = !picked && occupied.includes(counter.id)
                return (
                  <button
                    key={counter.id}
                    type="button"
                    disabled={disabled || busy}
                    aria-pressed={picked}
                    onClick={() => onPick(counter.id)}
                    style={busy ? undefined : { background: zone.color }}
                    className={`min-h-[54px] rounded-xl px-2 text-[15px] leading-tight font-bold active:scale-[0.98] ${
                      busy ? 'bg-slate-200 text-slate-500' : 'text-white disabled:opacity-45'
                    } ${picked ? 'ring-4 ring-focus ring-offset-2' : ''}`}
                  >
                    {counter.name}
                    {busy && <span className="block text-[11px] font-semibold">Đang có người</span>}
                  </button>
                )
              })}
          </div>
        </section>
      ))}
    </div>
  )
}
