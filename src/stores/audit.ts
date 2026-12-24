import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { newId } from '../lib/id'
import type { AuditEntry, StaffRef } from '../types'
import { useSessionStore } from './session'
import { localJson } from './storage'

/** Nhật ký chỉ ghi thêm: store không có hàm sửa hay xóa */
export const useAuditStore = create<{ entries: AuditEntry[] }>()(
  persist(() => ({ entries: [] as AuditEntry[] }), { name: 'dsp.audit', storage: localJson() }),
)

const ref = (staff: StaffRef | null | undefined) =>
  staff ? { code: staff.code, name: staff.name } : null

export function audit(
  action: string,
  detail: string,
  options: { reason?: string; approver?: StaffRef | null } = {},
) {
  const { employee, supervisor } = useSessionStore.getState()
  const entry: AuditEntry = {
    id: newId(),
    at: new Date().toISOString(),
    action,
    detail,
    reason: options.reason ?? '',
    actor: ref(employee),
    // Việc làm trong lúc trưởng ca can thiệp đều ghi tên trưởng ca
    approver: ref(options.approver ?? supervisor),
  }
  useAuditStore.setState((state) => ({ entries: [...state.entries, entry] }))
}
