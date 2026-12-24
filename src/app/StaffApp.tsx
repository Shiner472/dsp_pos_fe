import { Navigate, Outlet, useLocation } from 'react-router'
import { Toasts } from '../components/Toasts'
import { VirtualKeyboard } from '../components/VirtualKeyboard'
import { LockScreen } from '../features/auth/LockScreen'
import { LoginPage } from '../features/auth/LoginPage'
import { PrintHost } from '../features/printing/PrintHost'
import { OpenShiftPage } from '../features/shift/OpenShiftPage'
import { ShiftTakenPage } from '../features/shift/ShiftTakenPage'
import { useSessionStore } from '../stores/session'
import { useShiftStore } from '../stores/shift'
import { useTerminalStore } from '../stores/terminal'
import { Header } from './Header'
import { OfflineBanner } from './OfflineBanner'
import { SupervisorBanner } from './SupervisorBanner'
import { useBackground } from './useBackground'

export function StaffApp() {
  useBackground()
  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ paddingBottom: 'var(--kb-h, 0px)' }}
    >
      <Screen />
      <PrintHost />
      <Toasts />
      <VirtualKeyboard />
    </div>
  )
}

/** Chọn quầy → Đăng nhập → Mở ca → Bán vé */
function Screen() {
  const { pathname } = useLocation()
  const counterId = useTerminalStore((state) => state.counterId)
  const { employee, forceCloser, lock } = useSessionStore()
  const shift = useShiftStore((state) => state.current)

  if (!counterId || !employee) return <LoginPage />
  if (!shift) return <OpenShiftPage employee={employee} />
  if (shift.cashier.code !== employee.code && !forceCloser) return <ShiftTakenPage shift={shift} />
  if (forceCloser && pathname !== '/close') return <Navigate to="/close" replace />
  return (
    <>
      <Header />
      <OfflineBanner />
      <SupervisorBanner />
      <main className="flex min-h-0 flex-1">
        <Outlet />
      </main>
      {lock && <LockScreen shift={shift} lock={lock} />}
    </>
  )
}
