interface SwitchProps {
  label: string
  hint?: string
  checked: boolean
  onChange: (value: boolean) => void
}

export function Switch({ label, hint, checked, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center gap-3 py-1 text-left"
    >
      <span className="flex-1">
        <span className="block text-[15px] font-bold">{label}</span>
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </span>
      <span
        className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${
          checked ? 'justify-end bg-brand' : 'justify-start bg-slate-300'
        }`}
      >
        <span className="size-5 rounded-full bg-white shadow" />
      </span>
    </button>
  )
}
