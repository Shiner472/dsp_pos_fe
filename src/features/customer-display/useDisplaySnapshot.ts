import { useEffect, useState } from 'react'
import { readSnapshot, subscribeSnapshot, type DisplaySnapshot } from '../../services/display'

const THANKS_MS = 6000

/** Giữ lời cảm ơn thêm vài giây sau khi nhân viên đã sang đơn mới */
export function useDisplaySnapshot() {
  const [data, setData] = useState<DisplaySnapshot>(readSnapshot)
  useEffect(() => {
    let previous = readSnapshot().phase
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = subscribeSnapshot((next) => {
      clearTimeout(timer)
      const thanking = previous === 'done' && next.phase === 'idle'
      if (thanking) {
        timer = setTimeout(() => {
          previous = 'idle'
          setData(next)
        }, THANKS_MS)
      } else {
        previous = next.phase
        setData(next)
      }
    })
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [])
  return data
}
