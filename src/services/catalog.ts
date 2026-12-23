/* Danh mục vé, giá, quầy. Khi có API: thay thân hàm bằng lời gọi axios, giữ nguyên kiểu trả về. */
import { occupiedCounterIds } from '../data/occupiedCounters'
import { categories } from '../data/categories'
import { counterCatalogs, counters, counterZones } from '../data/counters'
import { products } from '../data/products'
import type { Category, Counter, CounterZone, Product } from '../types'

export interface CounterCatalog {
  categories: Category[]
  products: Product[]
}

export const listZones = (): CounterZone[] => counterZones
export const listCounters = (): Counter[] => counters
export const getCounter = (id: string | null) => counters.find((counter) => counter.id === id)
export const getZone = (id: string | undefined) => counterZones.find((zone) => zone.id === id)

/**
 * Các khu cùng nhóm với quầy đang chọn: ba khu cổng là một nhóm, Đầm Sen Nước và
 * Quầy trò chơi mỗi khu một nhóm. Giao dịch ca và Báo cáo chỉ xem trong nhóm này.
 */
export function listAreaZones(counterId: string): CounterZone[] {
  const own = getZone(getCounter(counterId)?.zoneId)
  return counterZones.filter((zone) => (own?.isGate ? zone.isGate : zone.id === own?.id))
}

export function listAreaCounters(counterId: string): Counter[] {
  const zoneIds = new Set(listAreaZones(counterId).map((zone) => zone.id))
  return counters.filter((counter) => zoneIds.has(counter.zoneId))
}

/** Vé được Admin cấu hình cho quầy, xếp theo loại rồi theo thứ tự cấu hình */
export async function fetchCounterCatalog(counterId: string): Promise<CounterCatalog> {
  const catalogId = getCounter(counterId)?.catalogId
  const ids = new Set(catalogId ? counterCatalogs[catalogId] : [])
  const sold = products.filter((product) => ids.has(product.id))
  const used = categories.filter((category) => sold.some((p) => p.categoryId === category.id))
  return {
    categories: used,
    products: used.flatMap((category) => sold.filter((p) => p.categoryId === category.id)),
  }
}

/** Quầy đang có người làm ở máy khác (tạm lấy từ data) */
export const listOccupiedCounterIds = () => occupiedCounterIds
