import { createJSONStorage, type StateStorage } from 'zustand/middleware'
import { toast } from './ui'

/** Bộ nhớ trình duyệt đầy hoặc bị chặn thì báo ngay, không im lặng làm mất đơn */
const guard = (getStorage: () => Storage): StateStorage => ({
  getItem: (name) => getStorage().getItem(name),
  setItem: (name, value) => {
    try {
      getStorage().setItem(name, value)
    } catch (error) {
      console.error('Không ghi được bộ nhớ trình duyệt', name, error)
      toast('Không lưu được dữ liệu trên máy. Ngừng bán và báo IT trước khi tải lại trang.', 'error')
    }
  },
  removeItem: (name) => getStorage().removeItem(name),
})

export const localJson = <T>() => createJSONStorage<T>(() => guard(() => localStorage))
export const sessionJson = <T>() => createJSONStorage<T>(() => guard(() => sessionStorage))

export const renameLead = <T extends { code: string }>(staff: T): T =>
  staff.code === 'QL01' ? { ...staff, code: 'TC01' } : staff
