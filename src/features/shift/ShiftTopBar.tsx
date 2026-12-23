import logo from '../../assets/logo.png'
import { FullscreenButton } from '../../components/FullscreenButton'
import { getCounter } from '../../services/catalog'
import { logout } from '../../stores/session'
import { useTerminalStore } from '../../stores/terminal'
import type { StaffRef } from '../../types'

export function ShiftTopBar({ employee }: { employee: StaffRef | null }) {
  const counterId = useTerminalStore((state) => state.counterId)
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 bg-brand px-4 text-white">
      <span className="rounded-xl bg-white p-1">
        <img src={logo} alt="" className="h-9 w-[45px]" />
      </span>
      <div className="flex-1 leading-tight">
        <div className="text-[16px] font-extrabold">{getCounter(counterId)?.name}</div>
        <div className="text-[13px] text-emerald-100">
          {employee?.code} {employee?.name} · chưa vào ca
        </div>
      </div>
      <FullscreenButton className="bg-white/15" />
      <button type="button" onClick={() => logout()} className="btn bg-white/15">
        Đăng xuất
      </button>
    </header>
  )
}
