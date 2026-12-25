import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Note } from '../components/Note'
import { PinDialog } from '../components/PinDialog'
import { Popover } from '../components/Popover'
import { Switch } from '../components/Switch'
import { formatTime } from '../lib/time'
import { closeCustomerDisplay, openCustomerDisplay } from '../services/display'
import { flushQueue, isServerConfigured } from '../services/sync'
import { audit } from '../stores/audit'
import { useOrderStore } from '../stores/orders'
import { PrinterPicker } from '../features/printing/PrinterPicker'
import { PRINTER_LINK_LABELS, isPrinterDown, printerBridge } from '../services/printer'
import { printMakeup, setJobStatus, setPrinterFaulty, usePrintStore } from '../stores/print'
import { lockScreen } from '../stores/session'
import { useTerminalStore } from '../stores/terminal'
import { toast, useUiStore } from '../stores/ui'
import type { PrintJobStatus } from '../types'

const Title = ({ children }: { children: string }) => (
  <h2 className="mb-2 text-[17px] font-extrabold">{children}</h2>
)

export function SyncMenu() {
  const queue = useOrderStore((state) => state.queue)
  const online = useUiStore((state) => state.online)
  const configured = isServerConfigured()
  const held = queue[0]?.status === 'held'
  return (
    <Popover
      icon="sync"
      label={`Đồng bộ, ${queue.length} bản ghi chờ gửi`}
      tone={!online || held ? 'warn' : 'ok'}
      badge={queue.length > 99 ? '99+' : queue.length}
    >
      {() => (
        <>
          <Title>Đồng bộ</Title>
          <p className="text-[14px]">
            <b>{queue.length}</b> bản ghi (đơn, ca) đang lưu trên máy và chờ gửi.
          </p>
          {configured ? (
            <button
              type="button"
              disabled={!online}
              onClick={() => void flushQueue()}
              className="btn btn-brand mt-3 w-full"
            >
              Gửi lại ngay
            </button>
          ) : (
            <Note tone="warn" className="mt-3">
              Chưa kết nối POS server. Dữ liệu chỉ nằm trên máy này.
            </Note>
          )}
          {held && (
            <Note tone="warn" className="mt-2">
              Server chưa xử lý được bản ghi {queue[0].refId}. Các bản ghi sau đang chờ.
            </Note>
          )}
        </>
      )}
    </Popover>
  )
}

export function DisplayMenu() {
  const connected = useUiStore((state) => state.customerDisplay)
  return (
    <Popover
      icon="monitor"
      label={connected ? 'Màn hình khách đang mở' : 'Màn hình khách chưa mở'}
      tone={connected ? 'ok' : 'warn'}
      badge={connected ? undefined : '!'}
    >
      {(close) => (
        <>
          <Title>Màn hình khách</Title>
          <p className="text-[14px]">
            {connected
              ? 'Đang mở và cập nhật theo đơn hàng.'
              : 'Chưa mở. Bấm nút để mở trên màn hình thứ hai và phóng to.'}
          </p>
          <button
            type="button"
            onClick={async () => {
              close()
              if (!(await openCustomerDisplay()))
                toast('Trình duyệt đang chặn cửa sổ, bấm lại nút này', 'error')
            }}
            className="btn btn-brand mt-3 w-full"
          >
            {connected ? 'Hiện lại cửa sổ' : 'Mở màn hình khách'}
          </button>
          {connected && (
            <button
              type="button"
              onClick={() => {
                closeCustomerDisplay()
                close()
              }}
              className="btn btn-plain mt-2 w-full"
            >
              Đóng màn khách
            </button>
          )}
        </>
      )}
    </Popover>
  )
}

const JOB_STATUS: Record<PrintJobStatus, [string, string]> = {
  waiting: ['Chờ', 'bg-slate-200 text-slate-700'],
  printing: ['Đang in', 'bg-amber-200 text-amber-900'],
  sent: ['Đã gửi', 'bg-emerald-200 text-emerald-900'],
  error: ['Lỗi', 'bg-rose-200 text-rose-900'],
  makeup: ['Chờ in bù', 'bg-amber-200 text-amber-900'],
}

export function PrintQueueMenu() {
  const { jobs, faulty } = usePrintStore()
  const active = jobs.filter((job) => job.status !== 'sent')
  const makeup = jobs.filter((job) => job.status === 'makeup')
  return (
    <Popover
      icon="queue"
      label={`Hàng chờ in, ${active.length} việc`}
      tone={makeup.length || active.some((job) => job.status === 'error') ? 'warn' : 'ok'}
      badge={active.length}
    >
      {() => (
        <>
          <Title>Hàng chờ in</Title>
          {jobs.length === 0 && <p className="text-[14px] text-muted">Không có việc in.</p>}
          <ul className="divide-y divide-line">
            {[...active, ...jobs.filter((job) => job.status === 'sent').reverse()].map((job) => (
              <li key={job.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-bold break-words">{job.label}</div>
                  <div className="text-[12px] text-muted">{formatTime(job.at)}</div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold whitespace-nowrap ${JOB_STATUS[job.status][1]}`}
                >
                  {JOB_STATUS[job.status][0]}
                </span>
                {job.status === 'error' && (
                  <button
                    type="button"
                    onClick={() => setJobStatus(job.id, faulty ? 'makeup' : 'waiting')}
                    className="btn btn-danger px-3"
                  >
                    Thử lại
                  </button>
                )}
              </li>
            ))}
          </ul>
          {makeup.length > 0 && (
            <button
              type="button"
              disabled={faulty}
              onClick={printMakeup}
              className="btn btn-brand mt-2 w-full"
            >
              {faulty ? 'Sửa máy in rồi in bù' : `In bù tất cả (${makeup.length})`}
            </button>
          )}
        </>
      )}
    </Popover>
  )
}

export function PrinterMenu() {
  const { faulty, jobs } = usePrintStore()
  const makeup = jobs.filter((job) => job.status === 'makeup').length
  const link = useUiStore((state) => state.printerLink)
  const down = link !== null && isPrinterDown(link)
  return (
    <Popover
      icon="printer"
      label={faulty ? 'Máy in đang hỏng' : down ? PRINTER_LINK_LABELS[link] : 'Máy in hoạt động'}
      tone={faulty || down ? 'error' : 'ok'}
      badge={faulty || down ? '!' : undefined}
    >
      {() => (
        <>
          <Title>Máy in vé</Title>
          <p className="text-[14px]">
            {faulty
              ? 'Đang báo hỏng. Vé bán lúc này vào hàng chờ In bù.'
              : printerBridge()
                ? 'Chọn máy in vé của quầy này.'
                : 'Đang in qua máy in mặc định của Windows.'}
          </p>
          {printerBridge() && (
            <div className="mt-2">
              <PrinterPicker />
            </div>
          )}
          <button
            type="button"
            onClick={() => setPrinterFaulty(!faulty)}
            className={`btn mt-3 w-full ${faulty ? 'btn-brand' : 'btn-warn'}`}
          >
            {faulty ? 'Máy in đã hoạt động lại' : 'Báo hết giấy / máy in hỏng'}
          </button>
          {!faulty && makeup > 0 && (
            <button type="button" onClick={printMakeup} className="btn btn-brand mt-2 w-full">
              In bù tất cả ({makeup})
            </button>
          )}
        </>
      )}
    </Popover>
  )
}

const DRAWER_REASONS = ['Đổi tiền lẻ', 'Kiểm tra két', 'Khác']

export function SettingsMenu() {
  const navigate = useNavigate()
  const touchKeyboard = useTerminalStore((state) => state.touchKeyboard)
  const [drawerReason, setDrawerReason] = useState<string | null>(null)
  const [pickReason, setPickReason] = useState(false)
  return (
    <>
      <Popover icon="settings" label="Cài đặt máy POS">
        {(close) => (
          <>
            <Title>Cài đặt nhanh</Title>
            <Switch
              label="Bàn phím ảo"
              hint="Hiện khi chạm vào ô nhập"
              checked={touchKeyboard}
              onChange={(value) => useTerminalStore.setState({ touchKeyboard: value })}
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  close()
                  lockScreen('Nhân viên tự khóa')
                }}
                className="btn btn-plain px-2"
              >
                Khóa màn hình
              </button>
              <button
                type="button"
                onClick={() => setPickReason(!pickReason)}
                className="btn btn-plain px-2"
              >
                Mở két
              </button>
            </div>
            {pickReason && (
              <div className="mt-2 rounded-xl bg-brand-soft p-2">
                <p className="mb-1 text-[13px] font-bold">Lý do mở két ngoài bán hàng</p>
                <div className="flex flex-wrap gap-1.5">
                  {DRAWER_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => {
                        setPickReason(false)
                        close()
                        setDrawerReason(reason)
                      }}
                      className="btn btn-plain bg-white px-3"
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                close()
                navigate('/settings')
              }}
              className="btn btn-brand mt-3 w-full"
            >
              Cài đặt nâng cao
            </button>
          </>
        )}
      </Popover>
      {drawerReason && (
        <PinDialog
          title="Mở két ngoài bán hàng"
          permission="pos.approve"
          info={`Lý do: ${drawerReason}`}
          onClose={() => setDrawerReason(null)}
          onApproved={(approver) => {
            audit('Mở két ngoài bán hàng', 'Mở bằng chìa khóa', { reason: drawerReason, approver })
            toast('Đã ghi nhật ký. Mở két bằng chìa khóa, POS chưa nối với két điện tử.')
            setDrawerReason(null)
          }}
        />
      )}
    </>
  )
}
