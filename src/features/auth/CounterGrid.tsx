import { listCounters, listZones } from '../../services/catalog'

interface CounterGridProps {
  value: string | null
  onPick: (counterId: string) => void
  disabled?: boolean
}

export function CounterGrid({ value, onPick, disabled = false }: CounterGridProps) {
  const counters = listCounters()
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
                return (
                  <button
                    key={counter.id}
                    type="button"
                    disabled={disabled}
                    aria-pressed={picked}
                    onClick={() => onPick(counter.id)}
                    style={{ background: zone.color }}
                    className={`min-h-[54px] rounded-xl px-2 text-[15px] leading-tight font-bold text-white active:scale-[0.98] disabled:opacity-45 ${
                      picked ? 'ring-4 ring-focus ring-offset-2' : ''}`}
                  >
                    {counter.name}
                  </button>
                )
              })}
          </div>
        </section>
      ))}
    </div>
  )
}
