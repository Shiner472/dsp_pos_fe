/** Sắp theo thứ tự đã lưu; phần tử mới (chưa có trong thứ tự) giữ vị trí ở cuối */
export function applyOrder<T extends { id: string }>(items: T[], order: string[] | undefined) {
  if (!order?.length) return items
  const rank = new Map(order.map((id, index) => [id, index]))
  const rankOf = (item: T) => rank.get(item.id) ?? order.length
  return [...items].sort((a, b) => rankOf(a) - rankOf(b))
}

export function swap(ids: string[], a: string, b: string) {
  return ids.map((id) => (id === a ? b : id === b ? a : id))
}

/** Đưa `id` tới vị trí của `target`, đẩy các phần tử giữa hai vị trí */
export function moveTo(ids: string[], id: string, target: string) {
  const from = ids.indexOf(id)
  const to = ids.indexOf(target)
  if (from < 0 || to < 0 || from === to) return ids
  const next = ids.filter((item) => item !== id)
  next.splice(to, 0, id)
  return next
}
