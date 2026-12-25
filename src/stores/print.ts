import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { newId } from '../lib/id'
import type { PrintJob } from '../types'
import { audit } from './audit'
import { localJson } from './storage'
import { toast } from './ui'

const KEEP_FINISHED = 10

interface PrintState {
  jobs: PrintJob[]
  /** Trình duyệt không đọc được trạng thái máy in, nên nhân viên báo khi máy in hỏng */
  faulty: boolean
  /** Đã chọn "Vẫn thanh toán" khi máy in hỏng */
  faultAccepted: boolean
}

export const usePrintStore = create<PrintState>()(
  persist(() => ({ jobs: [], faulty: false, faultAccepted: false }) as PrintState, {
    name: 'dsp.print',
    storage: localJson(),
    // Trang bị tải lại khi đang in: không tự in lần hai, để nhân viên quyết định
    merge: (saved, current) => {
      const state = { ...current, ...(saved as Partial<PrintState>) }
      return {
        ...state,
        jobs: state.jobs.map((job) =>
          job.status === 'printing' ? { ...job, status: 'error' as const } : job,
        ),
      }
    },
  }),
)

const setJobs = (map: (jobs: PrintJob[]) => PrintJob[]) =>
  usePrintStore.setState((state) => {
    const jobs = map(state.jobs)
    const finished = jobs.filter((job) => job.status === 'sent').slice(-KEEP_FINISHED)
    return { jobs: jobs.filter((job) => job.status !== 'sent' || finished.includes(job)) }
  })

export const setJobStatus = (id: string, status: PrintJob['status']) =>
  setJobs((jobs) => jobs.map((job) => (job.id === id ? { ...job, status } : job)))

export function enqueuePrint(job: Pick<PrintJob, 'kind' | 'label' | 'refId' | 'ticketCodes'>) {
  const { faulty } = usePrintStore.getState()
  const priority = job.kind === 'order'
  const item: PrintJob = {
    ...job,
    id: newId(),
    at: new Date().toISOString(),
    status: faulty ? 'makeup' : 'waiting',
    priority,
  }
  setJobs((jobs) => {
    const index = priority ? jobs.findIndex((j) => j.status === 'waiting' && !j.priority) : -1
    return index < 0 ? [...jobs, item] : [...jobs.slice(0, index), item, ...jobs.slice(index)]
  })
}

export function printTestPage() {
  enqueuePrint({ kind: 'test', label: 'Trang in thử', refId: '' })
  toast('Đã đưa trang in thử vào hàng chờ')
}

export function printMakeup() {
  const count = usePrintStore.getState().jobs.filter((job) => job.status === 'makeup').length
  setJobs((jobs) =>
    jobs.map((job) => (job.status === 'makeup' ? { ...job, status: 'waiting' as const } : job)),
  )
  audit('In bù', `${count} việc in`)
}

export function setPrinterFaulty(faulty: boolean) {
  usePrintStore.setState({ faulty, faultAccepted: false })
  // Việc chưa in chuyển sang chờ in bù, không tự chạy khi máy in đang hỏng
  if (faulty) {
    setJobs((jobs) =>
      jobs.map((job) => (job.status === 'waiting' ? { ...job, status: 'makeup' as const } : job)),
    )
  }
  audit('Trạng thái máy in', faulty ? 'Báo hỏng' : 'Đã hoạt động lại')
}
