import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { PinDialog } from '../../components/PinDialog'
import { getCounter } from '../../services/catalog'
import { audit } from '../../stores/audit'
import { useTerminalStore } from '../../stores/terminal'
import { toast } from '../../stores/ui'
import type { Employee } from '../../types'
import { CounterGrid } from '../auth/CounterGrid'

interface ChangeCounterDialogProps {
  /** Người đã duyệt trước khi mở; không có thì chọn quầy xong mới hỏi PIN */
  approver?: Employee
  onClose: () => void
}

export function ChangeCounterDialog({ approver, onClose }: ChangeCounterDialogProps) {
  const counterId = useTerminalStore((state) => state.counterId)
  const [picked, setPicked] = useState<string | null>(null)
  const nameOf = (id: string | null) => getCounter(id)?.name ?? ''

  const change = (id: string, by: Employee) => {
    audit('Đổi quầy', `${nameOf(counterId)} → ${nameOf(id)}`, { approver: by })
    useTerminalStore.setState({ counterId: id })
    toast(`Đã đổi sang ${nameOf(id)}`)
    onClose()
  }
  const pick = (id: string) => {
    if (id === counterId) onClose()
    else if (approver) change(id, approver)
    else setPicked(id)
  }

  if (picked) {
    return (
      <PinDialog
        title={`Đổi sang ${nameOf(picked)}`}
        permission="pos.terminal.setup"
        info="Bảng giá và loại vé của quầy mới được áp dụng ngay."
        onClose={() => setPicked(null)}
        onApproved={(by) => change(picked, by)}
      />
    )
  }
  return (
    <Dialog title="Chọn quầy mới" onClose={onClose} width={900}>
      <CounterGrid value={counterId} onPick={pick} />
    </Dialog>
  )
}
