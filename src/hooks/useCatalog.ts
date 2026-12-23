import { useQuery } from '@tanstack/react-query'
import { fetchCounterCatalog } from '../services/catalog'
import { useTerminalStore } from '../stores/terminal'

export function useCatalog() {
  const counterId = useTerminalStore((state) => state.counterId)
  return useQuery({
    queryKey: ['catalog', counterId],
    queryFn: () => fetchCounterCatalog(counterId ?? ''),
    enabled: !!counterId,
    // Bảng giá có thể tự đổi theo ngày hoặc khung giờ
    refetchInterval: 60_000,
  })
}
