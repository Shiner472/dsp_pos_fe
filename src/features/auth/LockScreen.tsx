import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { PinPad } from '../../components/PinPad'
import { cartQty } from '../../lib/payment'
import { formatTime } from '../../lib/time'
import { findEmployeeByPin } from '../../services/auth'
import { audit } from '../../stores/audit'
import { useSellStore } from '../../stores/sell'
import { useSessionStore } from '../../stores/session'
import type { Shift } from '../../types'

export function LockScreen({
  shift,
  lock,
}: {
  shift: Shift
  lock: { at: string; reason: string }
}) {
  const items = useSellStore((state) => state.items)
  const forceCloser = useSessionStore((state) => state.forceCloser)
  const [wrong, setWrong] = useState(false)
  const owner = forceCloser ?? shift.cashier

  const submit = async (pin: string) => {
    const employee = await findEmployeeByPin(pin)
    if (employee?.code !== owner.code) {
      setWrong(true)
      audit('Mở khóa màn hình thất bại', 'PIN không phải của người đang giữ ca')
      return false
    }
    useSessionStore.setState({ lock: null })
    audit('Mở khóa màn hình', '')
    return true
  }
  return (
    <div
      role="dialog"
      aria-label="Màn hình đã khóa"
      className="fixed inset-0 z-80 flex items-center justify-center bg-brand-deep"
    >
      <div className="w-[420px] rounded-3xl bg-white p-7 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Icon name="lock" className="size-7" />
        </span>
        <h2 className="mt-2 text-[22px] font-extrabold">Màn hình đã khóa</h2>
        <p className="text-[14px] text-muted">
          {lock.reason} lúc {formatTime(lock.at)}
          {items.length > 0 && `. Đơn đang mở có ${cartQty(items)} vé, được giữ nguyên.`}
        </p>
        <p className={`my-3 text-[14px] font-bold ${wrong ? 'text-danger' : ''}`}>
          {wrong ? 'PIN sai hoặc không phải của ' : 'Nhập PIN của '}
          {owner.name} ({owner.code})
        </p>
        <PinPad onSubmit={submit} />
      </div>
    </div>
  )
}
