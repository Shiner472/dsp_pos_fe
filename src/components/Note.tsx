import type { ReactNode } from 'react'

const tones = {
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  ok: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  warn: 'border-amber-300 bg-amber-50 text-amber-900',
  error: 'border-rose-200 bg-rose-50 text-rose-900',
}

export function Note({
  tone = 'info',
  children,
  className = '',
}: {
  tone?: keyof typeof tones
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-xl border px-3 py-2 text-[14px] ${tones[tone]} ${className}`}>
      {children}
    </div>
  )
}
