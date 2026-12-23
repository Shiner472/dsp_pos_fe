/* Đẩy đơn và ca lên POS server theo đúng thứ tự phát sinh. */
import { useOrderStore } from '../stores/orders'
import { useUiStore } from '../stores/ui'
import type { SyncRecord } from '../types'

export type SyncTransport = (record: SyncRecord) => Promise<'accepted' | 'pending'>

/** Chưa có API: null. Khi có, gán hàm gửi một bản ghi lên server. */
export const transport: SyncTransport | null = null as SyncTransport | null

export const isServerConfigured = () => transport !== null

let running = false

/** Server trả "pending" hoặc lỗi thì dừng tại bản ghi đó, không bỏ qua */
export async function flushQueue() {
  if (!transport || running || !useUiStore.getState().online) return
  running = true
  try {
    for (;;) {
      const record = useOrderStore.getState().queue[0]
      if (!record) break
      const result = await transport(record)
      if (result === 'pending') {
        useOrderStore.getState().holdRecord(record.id)
        break
      }
      useOrderStore.getState().removeRecord(record.id)
    }
  } catch (error) {
    console.error('Đồng bộ lỗi, giữ nguyên hàng đợi', error)
  } finally {
    running = false
  }
}
