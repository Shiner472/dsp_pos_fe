import { useState } from 'react'
import logo from '../../assets/logo.png'
import senno from '../../assets/senno.jpg'
import senny from '../../assets/senny.jpg'
import { FullscreenButton } from '../../components/FullscreenButton'
import { Note } from '../../components/Note'
import { PinDialog } from '../../components/PinDialog'
import { PinPad } from '../../components/PinPad'
import { useNow } from '../../hooks/useNow'
import { formatTime } from '../../lib/time'
import { findEmployeeByPin } from '../../services/auth'
import { getCounter, getZone } from '../../services/catalog'
import { audit } from '../../stores/audit'
import { login, useSessionStore } from '../../stores/session'
import { useShiftStore } from '../../stores/shift'
import { MAX_PIN_FAILS, useTerminalStore } from '../../stores/terminal'
import { toast } from '../../stores/ui'
import { ChangeCounterDialog } from '../shift/ChangeCounterDialog'
import { CounterGrid } from './CounterGrid'

export function LoginPage() {
  const { counterId, pinFails, loginLockedUntil, recordPinFail, resetPinFails } = useTerminalStore()
  const closedMessage = useSessionStore((state) => state.closedMessage)
  const now = useNow(1000)
  const [unlocking, setUnlocking] = useState(false)
  const [changing, setChanging] = useState(false)
  const counter = getCounter(counterId)
  const zone = getZone(counter?.zoneId)
  const locked = !!loginLockedUntil && loginLockedUntil > now.getTime()
  // Hết 15 phút khóa thì được thử lại từ đầu
  const fails = loginLockedUntil && !locked ? 0 : pinFails

  const openCounters = () => {
    const shift = useShiftStore.getState().current
    if (!shift) return setChanging(true)
    toast(`Quầy đang có ca mở của ${shift.cashier.name}. Chốt ca trước khi đổi quầy.`, 'error')
  }

  const submit = async (pin: string) => {
    if (loginLockedUntil && !locked) resetPinFails()
    const employee = await findEmployeeByPin(pin)
    if (!employee) {
      if (recordPinFail()) {
        audit('Khóa đăng nhập', `Sai PIN ${MAX_PIN_FAILS} lần, khóa máy 15 phút`)
      }
      return false
    }
    resetPinFails()
    login(employee)
    audit('Đăng nhập', counter?.name ?? '')
    return true
  }

  return (
    <div className="flex h-full">
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-linear-to-br from-brand to-brand-deep p-10 text-white">
        <div className="absolute -right-24 -bottom-24 size-[380px] rounded-full bg-white/5" />
        <div className="flex items-center gap-4">
          <span className="rounded-2xl bg-white p-2">
            <img src={logo} alt="" className="h-14 w-[70px]" />
          </span>
          <div>
            <div className="text-[22px] font-extrabold">ĐẦM SEN PARK</div>
            <div className="text-[14px] text-emerald-100">Phần mềm bán vé tại quầy</div>
          </div>
        </div>
        <h1 className="text-[44px] leading-[1.15] font-extrabold">
          Đăng nhập
          <br />
          ca bán vé
        </h1>
        <div className="flex items-center gap-3 text-[14px] text-emerald-100">
          <img src={senno} alt="" className="size-14 rounded-full ring-3 ring-white" />
          <img src={senny} alt="" className="size-14 rounded-full ring-3 ring-white" />
          Senno & Senny chúc ca làm việc thuận lợi!
        </div>
      </div>

      <div className="relative flex w-[440px] shrink-0 flex-col justify-center gap-4 bg-brand-soft px-9">
        <FullscreenButton className="absolute top-3 right-3 border border-line bg-white text-brand" />
        <button
          type="button"
          onClick={openCounters}
          aria-label={`Quầy hiện tại: ${counter?.name ?? 'chưa chọn'}. Bấm để đổi quầy`}
          className="card flex items-center gap-3 px-4 py-3 text-left active:bg-slate-50"
        >
          <span className="size-3.5 rounded-sm" style={{ background: zone?.color }} />
          <span className="min-w-0 flex-1">
            <span className="field-label block">Quầy hiện tại</span>
            <span className="block text-[18px] font-extrabold">
              {counter?.name ?? 'Chưa chọn quầy'}
            </span>
            <span className="block text-[13px] text-muted">{zone?.name}</span>
          </span>
          <span className="text-[14px] font-bold text-brand">Đổi quầy</span>
        </button>
        {closedMessage && <Note tone="ok">{closedMessage}</Note>}
        {locked ? (
          <Note tone="error">
            <b>Máy tạm khóa đăng nhập đến {formatTime(new Date(loginLockedUntil))}</b>
            <p>Đã nhập sai PIN {MAX_PIN_FAILS} lần. Chờ 15 phút hoặc nhờ người duyệt mở khóa.</p>
            <button type="button" onClick={() => setUnlocking(true)} className="btn btn-warn mt-2">
              Người duyệt mở khóa
            </button>
          </Note>
        ) : (
          fails > 0 && (
            <Note tone="error">
              Sai mã PIN, còn {MAX_PIN_FAILS - fails} lần trước khi khóa máy 15 phút.
            </Note>
          )
        )}
        <div>
          <div className="field-label mb-2 text-brand">Mã PIN 4 số</div>
          <PinPad size="lg" onSubmit={submit} disabled={locked || !counter || unlocking || changing} />
        </div>
      </div>

      {!counter && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-brand-deep/60 p-5">
          <div
            role="dialog"
            aria-label="Chọn quầy mặc định"
            className="flex max-h-full w-[920px] flex-col rounded-3xl bg-white shadow-2xl"
          >
            <div className="border-b border-line px-6 py-4">
              <h2 className="text-[22px] font-extrabold">Chọn quầy mặc định</h2>
              <p className="text-[14px] text-muted">
                Máy này chưa có quầy. Sau khi chọn, muốn đổi quầy cần người có quyền Cài đặt máy POS.
              </p>
            </div>
            <div className="overflow-y-auto px-6 py-4">
              <CounterGrid
                value={null}
                onPick={(id) => {
                  useTerminalStore.setState({ counterId: id })
                  audit('Chọn quầy mặc định', getCounter(id)?.name ?? id)
                }}
              />
            </div>
          </div>
        </div>
      )}
      {changing && <ChangeCounterDialog onClose={() => setChanging(false)} />}
      {unlocking && (
        <PinDialog
          title="Mở khóa đăng nhập"
          permission="pos.approve"
          onClose={() => setUnlocking(false)}
          onApproved={(approver) => {
            resetPinFails()
            audit('Mở khóa đăng nhập', 'Mở trước hạn 15 phút', { approver })
            setUnlocking(false)
          }}
        />
      )}
    </div>
  )
}
