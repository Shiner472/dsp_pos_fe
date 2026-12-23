import type { Employee, Permission } from '../types'

export interface EmployeeRecord extends Employee {
  pin: string
}

const cashier: Permission[] = ['pos.shift.close.self']
const lead: Permission[] = [
  'pos.approve',
  'pos.shift.close',
  'pos.shift.close.self',
  'pos.data_transfer',
  'pos.terminal.setup',
]

/** PIN của bản demo. Chỉ services/auth.ts được đọc trường này. */
export const employees: EmployeeRecord[] = [
  { code: 'NV0107', name: 'Nguyễn Thanh Hùng', role: 'cashier', permissions: cashier, pin: '1234' },
  { code: 'NV0112', name: 'Trần Thị Mai', role: 'cashier', permissions: cashier, pin: '2468' },
  { code: 'NV0125', name: 'Lê Minh Khoa', role: 'cashier', permissions: cashier, pin: '1357' },
  { code: 'QL01', name: 'Phạm Quốc Huy', role: 'lead', permissions: lead, pin: '9999' },
]
