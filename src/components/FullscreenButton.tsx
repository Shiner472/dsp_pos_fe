import { useSyncExternalStore } from 'react'
import { Icon } from './Icon'

const subscribe = (onChange: () => void) => {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}
const isFullscreen = () => !!document.fullscreenElement

/** Vào và thoát toàn màn hình bằng chạm, cho máy POS không có bàn phím */
export function FullscreenButton({ className = '' }: { className?: string }) {
  const active = useSyncExternalStore(subscribe, isFullscreen)
  if (!document.fullscreenEnabled) return null
  const label = active ? 'Thoát toàn màn hình' : 'Toàn màn hình'
  return (
    <button
      type="button"
      onClick={() => {
        const change = active
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
        // Trình duyệt từ chối thì giữ nguyên, người dùng bấm lại được
        change.catch(() => {})
      }}
      aria-label={label}
      title={label}
      className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${className}`}
    >
      <Icon name={active ? 'shrink' : 'expand'} />
    </button>
  )
}
