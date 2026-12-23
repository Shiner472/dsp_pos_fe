import { useUiStore } from '../stores/ui'

export function OfflineBanner() {
  const online = useUiStore((state) => state.online)
  if (online) return null
  return (
    <div role="status" className="bg-amber-100 px-4 py-1.5 text-[13px] font-bold text-amber-900">
      Mất kết nối, vẫn bán vé bình thường. Đơn được lưu trên máy và tự gửi khi có mạng.
    </div>
  )
}
