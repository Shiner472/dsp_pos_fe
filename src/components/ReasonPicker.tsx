interface ReasonPickerProps {
  options: string[]
  value: string
  onChange: (value: string) => void
}

export function ReasonPicker({ options, value, onChange }: ReasonPickerProps) {
  return (
    <div role="radiogroup" aria-label="Lý do" className="mt-3">
      <div className="field-label mb-1">Lý do</div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            onClick={() => onChange(option)}
            className={`btn px-3 ${value === option ? 'btn-brand' : 'btn-plain'}`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}
