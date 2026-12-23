import { useEffect, useState } from 'react'

const fit = (baseWidth: number, baseHeight: number) => {
  const scale = Math.min(window.innerWidth / baseWidth, window.innerHeight / baseHeight)
  return { scale, width: window.innerWidth / scale, height: window.innerHeight / scale }
}

/**
 * Khung thiết kế tối thiểu `baseWidth × baseHeight` được phóng cho vừa cửa sổ,
 * phần dư theo một chiều cộng thêm vào khung nên luôn phủ kín màn hình.
 */
export function useFitScale(baseWidth: number, baseHeight: number) {
  const [frame, setFrame] = useState(() => fit(baseWidth, baseHeight))
  useEffect(() => {
    const update = () => setFrame(fit(baseWidth, baseHeight))
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [baseWidth, baseHeight])
  return frame
}
