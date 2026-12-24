import { Navigate, Outlet } from 'react-router'
import { useSessionStore } from '../stores/session'

/** Giao dịch ca và Báo cáo chỉ dành cho Trưởng ca, kể cả khi đang vào can thiệp */
export function LeadOnly() {
  const isLead = useSessionStore((state) => state.employee?.role === 'lead' || !!state.supervisor)
  return isLead ? <Outlet /> : <Navigate to="/sell" replace />
}
