import { useState } from 'react'
import { MoneyInput } from '../../components/MoneyInput'
import { PinDialog } from '../../components/PinDialog'
import { formatMoney } from '../../lib/money'
import { formatDate } from '../../lib/time'
import { getCounter } from '../../services/catalog'
import { audit } from '../../stores/audit'
import { openShift } from '../../stores/shift'
import { useTerminalStore } from '../../stores/terminal'
import { toast } from '../../stores/ui'
import type { Employee } from '../../types'
import { ChangeCounterDialog } from './ChangeCounterDialog'
import { ShiftTopBar } from './ShiftTopBar'

export function OpenShiftPage({ employee }: { employee: Employee }) {
  const counterId = useTerminalStore((state) => state.counterId) ?? ''
  const counter = getCounter(counterId)
  const [cash, setCash] = useState(0)
  const [step, setStep] = useState<'pin' | null>(null)
  const [approver, setApprover] = useState<Employee | null>(null)

  const open = () => {
    openShift(counterId, employee, cash)
    audit('Mở ca', `${counter?.name} · tiền đầu ca ${formatMoney(cash)}`)
    toast('Đã mở ca', 'info', `Tiền đầu ca ${formatMoney(cash)}`)
  }
  return (
    <>
      <ShiftTopBar employee={employee} />
      <main className="min-h-0 flex-1 overflow-y-auto p-6">
        <section className="card mx-auto max-w-[760px] p-6">
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <h1 className="text-[24px] font-extrabold">Mở ca bán vé</h1>
              <p className="text-[14px] text-muted">
                {counter?.name} · {formatDate(new Date())}. Mở ca xong mới bán được vé.
              </p>
            </div>
            <button type="button" onClick={() => setStep('pin')} className="btn btn-plain">
              Đổi quầy
            </button>
          </div>
          <div className="mt-5 grid grid-cols-[1fr_240px] items-end gap-4">
            <div>
              <div className="field-label mb-1.5 text-brand">Tiền đầu ca</div>
              <MoneyInput
                value={cash}
                onChange={setCash}
                label="Tiền đầu ca"
                placeholder="Chạm để nhập, ví dụ 1.500.000"
                className={`h-[68px] text-left! ${cash ? 'text-[28px]' : 'text-[18px]'}`}
              />
            </div>
            <div className="rounded-2xl bg-brand px-4 py-2.5 text-white">
              <div className="text-[13px]">Tổng tiền đầu ca</div>
              <div className="text-[28px] leading-tight font-extrabold tabular-nums">
                {formatMoney(cash)}
              </div>
            </div>
          </div>
          <p className="mt-2 text-[13px] text-muted">
            Nhập một số tiền duy nhất. Chỉ đếm theo mệnh giá khi chốt ca.
          </p>
          <button type="button" onClick={open} className="btn btn-primary mt-5 h-14 px-7 text-[17px]">
            MỞ CA, BẮT ĐẦU BÁN VÉ
          </button>
        </section>
      </main>
      {step === 'pin' && (
        <PinDialog
          title="Đổi quầy của máy"
          permission="pos.terminal.setup"
          info="Bảng giá và loại vé của quầy mới được áp dụng ngay."
          onClose={() => setStep(null)}
          onApproved={(person) => {
            setStep(null)
            setApprover(person)
          }}
        />
      )}
      {approver && <ChangeCounterDialog approver={approver} onClose={() => setApprover(null)} />}
    </>
  )
}
