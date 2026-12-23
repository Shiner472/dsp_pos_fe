/* Kiểm tra PIN. Khi có API: gửi PIN lên POS server, không giữ PIN ở trình duyệt. */
import { employees } from '../data/employees'
import type { Employee, Permission } from '../types'

export async function findEmployeeByPin(pin: string): Promise<Employee | null> {
  const record = employees.find((employee) => employee.pin === pin)
  if (!record) return null
  const { code, name, role, permissions } = record
  return { code, name, role, permissions }
}

/** Người có PIN này và có quyền `permission` */
export async function findApprover(pin: string, permission: Permission) {
  const employee = await findEmployeeByPin(pin)
  return employee?.permissions.includes(permission) ? employee : null
}

export const listStaff = () => employees.map(({ code, name }) => ({ code, name }))
