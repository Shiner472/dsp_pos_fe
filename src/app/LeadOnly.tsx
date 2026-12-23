import { Navigate, Outlet } from 'react-router'
import { useSessionStore } from '../stores/session'

/** Giao dịch ca và Báo cáo chỉ dành cho Trưởng ca */
export function LeadOnly() {
  const isLead = useSessionStore((state) => state.employee?.role === 'lead')
  return isLead ? <Outlet /> : <Navigate to="/sell" replace />
}
