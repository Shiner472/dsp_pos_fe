import { useEffect, useRef } from 'react'
import { parkInfo } from '../../data/parkInfo'
import { enterFullscreen, listenFullscreen } from '../../services/display'
import { IdleScreen } from './IdleScreen'
import { OrderScreen } from './OrderScreen'
import { PaymentScreen } from './PaymentScreen'
import { useDisplaySnapshot } from './useDisplaySnapshot'
import { useFitScale } from './useFitScale'

const WIDTH = 1024
const HEIGHT = 768
/** Giữ đủ lâu thì thoát toàn màn hình, vì máy POS không có phím Esc */
const HOLD_TO_EXIT = 3000

/** Màn hình thứ hai, quay về phía khách. Không hiện thông tin nội bộ. */
export function CustomerDisplay() {
  const data = useDisplaySnapshot()
  const { scale, width, height } = useFitScale(WIDTH, HEIGHT)
  const hold = useRef<number>(undefined)
  const pressedAt = useRef(0)
  const release = () => clearTimeout(hold.current)
  useEffect(listenFullscreen, [])

  return (
    <div
      className="flex h-full items-center justify-center overflow-hidden select-none"
      onClick={(event) => event.timeStamp - pressedAt.current < HOLD_TO_EXIT && enterFullscreen()}
      onPointerDown={(event) => {
        pressedAt.current = event.timeStamp
        release()
        hold.current = window.setTimeout(() => {
          if (document.fullscreenElement) void document.exitFullscreen()
        }, HOLD_TO_EXIT)
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className="flex shrink-0 flex-col overflow-hidden bg-white"
        style={{ width, height, transform: `scale(${scale})` }}
      >
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {data.phase === 'idle' ? (
            <IdleScreen data={data} />
          ) : data.phase === 'order' ? (
            <OrderScreen data={data} />
          ) : (
            <PaymentScreen data={data} />
          )}
        </div>
        <footer className="flex h-[30px] shrink-0 items-center justify-center border-t border-slate-300 bg-slate-200 text-[13px] text-slate-700">
          {parkInfo.copyright}
        </footer>
      </div>
    </div>
  )
}
