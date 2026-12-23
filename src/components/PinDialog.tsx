import { useState, type ReactNode } from 'react'
import { findApprover } from '../services/auth'
import { audit } from '../stores/audit'
import type { Employee, Permission } from '../types'
import { Dialog } from './Dialog'
import { PinPad } from './PinPad'

const PERMISSION_LABELS: Record<Permission, string> = {
  'pos.approve': 'Duyệt trên POS',
  'pos.shift.close': 'Buộc chốt ca',
  'pos.shift.close.self': 'Chốt ca của mình',
  'pos.data_transfer': 'Chuyển / nhận dữ liệu POS',
  'pos.terminal.setup': 'Cài đặt máy POS',
}

interface PinDialogProps {
  title: string
  permission: Permission
  info?: ReactNode
  onApproved: (approver: Employee) => void
  onClose: () => void
}

export function PinDialog({ title, permission, info, onApproved, onClose }: PinDialogProps) {
  const [denied, setDenied] = useState(false)
  const label = PERMISSION_LABELS[permission]
  const submit = async (pin: string) => {
    const approver = await findApprover(pin, permission)
    if (!approver) {
      setDenied(true)
      audit('Từ chối duyệt', `${title} · PIN sai hoặc không có quyền ${label}`)
      return false
    }
    onApproved(approver)
    return true
  }
  return (
    <Dialog title={title} subtitle={`Cần quyền ${label}, có ghi nhật ký.`} onClose={onClose} width={400}>
      {info && (
        <div className="mb-3 rounded-xl bg-brand-soft px-3 py-2 text-[14px] text-brand-deep">{info}</div>
      )}
      <p className={`mb-2 text-[13px] ${denied ? 'font-bold text-danger' : 'text-muted'}`}>
        {denied ? `PIN sai hoặc không có quyền ${label}` : 'Người duyệt nhập PIN 4 số'}
      </p>
      <PinPad onSubmit={submit} />
    </Dialog>
  )
}
