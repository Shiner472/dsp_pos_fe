import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import logo from '../assets/logo.png'
import { FullscreenButton } from '../components/FullscreenButton'
import { Icon } from '../components/Icon'
import { PinDialog } from '../components/PinDialog'
import { HandbookDialog } from '../features/settings/HandbookDialog'
import { DisplayMenu, PrinterMenu, PrintQueueMenu, SettingsMenu, SyncMenu } from './HeaderMenus'
import { formatTime } from '../lib/time'
import { getCounter } from '../services/catalog'
import { logout, useSessionStore } from '../stores/session'
import { audit } from '../stores/audit'
import { useShiftStore } from '../stores/shift'
import { useUiStore } from '../stores/ui'

export function Header() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { employee, forceCloser, supervisor } = useSessionStore()
  const shift = useShiftStore((state) => state.current)
  const online = useUiStore((state) => state.online)
  const [handbook, setHandbook] = useState(false)
  const [calling, setCalling] = useState(false)
  if (!employee || !shift) return null

  const isLead = employee.role === 'lead' || !!supervisor
  const nav = forceCloser
    ? [{ to: '/close', label: 'Chốt ca' }]
    : [
        { to: '/sell', label: 'Bán vé' },
        ...(isLead
          ? [
              { to: '/orders', label: 'Giao dịch ca' },
              { to: '/reports', label: 'Báo cáo' },
            ]
          : []),
        { to: '/close', label: 'Chốt ca' },
      ]

  return (
    <header className="relative z-30 flex h-16 shrink-0 items-center gap-1.5 bg-brand px-3 text-white">
      <span className="shrink-0 rounded-xl bg-white p-1">
        <img src={logo} alt="Đầm Sen Park" className="h-9 w-[45px]" />
      </span>
      <div className="w-[136px] min-w-0 shrink leading-tight">
        <div className="truncate text-[15px] font-extrabold">{getCounter(shift.counterId)?.name}</div>
        <div className="truncate text-[12px] text-emerald-100">{employee.name}</div>
        <div className="truncate text-[11px] text-emerald-100">
          {employee.code} · ca {formatTime(shift.openedAt)}
        </div>
      </div>
      <nav className="flex shrink-0 gap-0.5">
        {/* Dùng nút thay cho link để trình duyệt không hiện địa chỉ ở góc dưới */}
        {nav.map(({ to, label }) => {
          const active = pathname === to
          return (
            <button
              key={to}
              type="button"
              onClick={() => navigate(to)}
              aria-current={active ? 'page' : undefined}
              className={`flex h-11 items-center rounded-xl px-2 text-[14px] font-bold whitespace-nowrap ${
                active ? 'bg-white text-brand' : 'text-white'
              }`}
            >
              {label}
            </button>
          )
        })}
      </nav>
      {!isLead && !forceCloser && (
        <button
          type="button"
          onClick={() => setCalling(true)}
          className="ml-1 flex h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 border-white/60 px-2.5 text-[14px] font-bold whitespace-nowrap"
        >
          <Icon name="lock" className="size-4" />
          Trưởng ca
        </button>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setHandbook(true)}
          aria-label="Cẩm nang ca trực"
          title="Cẩm nang ca trực"
          className="flex size-11 items-center justify-center rounded-xl bg-white/15"
        >
          <Icon name="book" />
        </button>
        <SyncMenu />
        <DisplayMenu />
        <PrintQueueMenu />
        <PrinterMenu />
        <span
          role="status"
          aria-label={online ? 'Mạng: Online' : 'Mạng: Offline'}
          title={online ? 'Online' : 'Offline'}
          className={`flex size-11 items-center justify-center rounded-xl border-2 ${
            online
              ? 'border-emerald-300 bg-white text-emerald-700'
              : 'border-rose-300 bg-rose-50 text-danger'
          }`}
        >
          <Icon name={online ? 'wifi' : 'wifiOff'} className="size-5" />
        </span>
        <SettingsMenu />
        <FullscreenButton className="bg-white/15" />
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/sell')
          }}
          aria-label="Đăng xuất"
          title="Đăng xuất"
          className="flex size-11 items-center justify-center rounded-xl bg-white/15"
        >
          <Icon name="logout" />
        </button>
      </div>
      {handbook && <HandbookDialog onClose={() => setHandbook(false)} />}
      {calling && (
        <PinDialog
          title="Trưởng ca vào can thiệp"
          permission="pos.approve"
          info="Được xem Giao dịch ca, Báo cáo và hoàn, đổi vé. Ca và tiền vẫn của thu ngân."
          onClose={() => setCalling(false)}
          onApproved={(lead) => {
            useSessionStore.setState({ supervisor: lead })
            audit('Trưởng ca vào can thiệp', `Ca của ${employee.name}`)
            setCalling(false)
            navigate('/orders')
          }}
        />
      )}
    </header>
  )
}
