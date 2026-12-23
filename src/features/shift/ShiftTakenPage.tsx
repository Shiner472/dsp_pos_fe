import { useState } from 'react'
import { PinDialog } from '../../components/PinDialog'
import { formatDateTime } from '../../lib/time'
import { getCounter } from '../../services/catalog'
import { logout, useSessionStore } from '../../stores/session'
import type { Shift } from '../../types'
import { ShiftTopBar } from './ShiftTopBar'

export function ShiftTakenPage({ shift }: { shift: Shift }) {
  const employee = useSessionStore((state) => state.employee)
  const [approving, setApproving] = useState(false)
  return (
    <>
      <ShiftTopBar employee={employee} />
      <main className="flex-1 p-8">
        <section className="card mx-auto max-w-[720px] p-6">
          <h1 className="text-[22px] font-extrabold">
            {getCounter(shift.counterId)?.name} đang có ca của {shift.cashier.name}
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Ca mở lúc {formatDateTime(shift.openedAt)}. {shift.cashier.name} ({shift.cashier.code}) đăng
            nhập để bán tiếp, hoặc người có quyền chốt ca hộ.
          </p>
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => setApproving(true)}
              className="btn btn-primary h-13 px-6"
            >
              Chốt ca hộ
            </button>
            <button type="button" onClick={() => logout()} className="btn btn-plain h-13 px-6">
              Đăng xuất
            </button>
          </div>
        </section>
      </main>
      {approving && (
        <PinDialog
          title={`Chốt ca hộ ${shift.cashier.name}`}
          permission="pos.shift.close"
          onClose={() => setApproving(false)}
          onApproved={(forceCloser) => useSessionStore.setState({ forceCloser })}
        />
      )}
    </>
  )
}
