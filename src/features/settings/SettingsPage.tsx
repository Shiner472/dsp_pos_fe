import { printTestPage } from '../../stores/print'
import { PrinterPicker } from '../printing/PrinterPicker'
import { printerBridge } from '../../services/printer'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from '../../components/Icon'
import { Note } from '../../components/Note'
import { Switch } from '../../components/Switch'
import { formatDateTime } from '../../lib/time'
import { getCounter, getZone } from '../../services/catalog'
import { openCustomerDisplay } from '../../services/display'
import { isBankConfigured } from '../../services/payment'
import { flushQueue, isServerConfigured } from '../../services/sync'
import { useOrderStore } from '../../stores/orders'
import { useTerminalStore } from '../../stores/terminal'
import { toast, useUiStore } from '../../stores/ui'

const TABS = { counter: 'Quầy bán vé', device: 'Thiết bị', sync: 'Đồng bộ' }
type TabId = keyof typeof TABS

export function SettingsPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<TabId>('counter')
  return (
    <div className="flex min-w-0 flex-1 flex-col p-4">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => navigate('/sell')} className="btn btn-plain">
          <Icon name="back" />
          Bán vé
        </button>
        <h1 className="text-[20px] font-extrabold">Cài đặt máy POS</h1>
      </div>
      <div className="mt-3 flex min-h-0 flex-1 gap-4">
        <nav className="flex w-[190px] shrink-0 flex-col gap-2">
          {(Object.keys(TABS) as TabId[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-13 rounded-xl px-4 text-left text-[15px] font-bold ${
                tab === id ? 'bg-brand text-white' : 'border border-line bg-white'
              }`}
            >
              {TABS[id]}
            </button>
          ))}
        </nav>
        <section className="card min-w-0 flex-1 overflow-y-auto p-5">
          {tab === 'counter' ? <CounterTab /> : tab === 'device' ? <DeviceTab /> : <SyncTab />}
        </section>
      </div>
    </div>
  )
}

function CounterTab() {
  const counter = getCounter(useTerminalStore((state) => state.counterId))
  return (
    <>
      <div className="field-label">Quầy của máy này</div>
      <div className="text-[24px] font-extrabold">{counter?.name}</div>
      <p className="text-muted">
        {getZone(counter?.zoneId)?.name}, máy số {String(counter?.terminalNo ?? 0).padStart(3, '0')}
      </p>
      <Note className="mt-4">
        Đang trong ca nên không đổi quầy được. Chốt ca, sau đó bấm Đổi quầy ở màn Mở ca (cần quyền Cài
        đặt máy POS).
      </Note>
    </>
  )
}

function DeviceTab() {
  const { touchKeyboard, telex, paperWidth } = useTerminalStore()
  const connected = useUiStore((state) => state.customerDisplay)
  return (
    <div className="divide-y divide-line">
      <Switch
        label="Bàn phím ảo"
        hint="Hiện khi chạm vào ô nhập"
        checked={touchKeyboard}
        onChange={(value) => useTerminalStore.setState({ touchKeyboard: value })}
      />
      <Switch
        label="Gõ tiếng Việt kiểu Telex"
        hint="Áp dụng cho bàn phím ảo"
        checked={telex}
        onChange={(value) => useTerminalStore.setState({ telex: value })}
      />
      {printerBridge() && (
        <div className="py-3">
          <b className="text-[15px]">Máy in vé</b>
          <div className="mt-1">
            <PrinterPicker />
          </div>
        </div>
      )}
      <div className="flex items-center gap-2 py-3">
        <div className="flex-1">
          <b className="text-[15px]">Khổ giấy in vé</b>
          <div className="text-[13px] text-muted">
            Chọn đúng khổ giấy của máy in vé
          </div>
        </div>
        {([80, 58] as const).map((width) => (
          <button
            key={width}
            type="button"
            aria-pressed={paperWidth === width}
            onClick={() => useTerminalStore.setState({ paperWidth: width })}
            className={`btn ${paperWidth === width ? 'btn-brand' : 'btn-plain'}`}
          >
            {width} mm
          </button>
        ))}
        {!printerBridge() && (
          <button type="button" onClick={printTestPage} className="btn btn-plain">
            <Icon name="printer" />
            In thử
          </button>
        )}
      </div>
      <div className="flex items-center gap-2 py-3">
        <div className="flex-1">
          <b className="text-[15px]">Màn hình khách</b>
          <div className="text-[13px] text-muted">
            {connected ? 'Đang mở' : 'Chưa mở. Bấm nút để mở trên màn hình thứ hai'}
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            if (!(await openCustomerDisplay()))
              toast('Trình duyệt đang chặn cửa sổ, bấm lại nút này', 'error')
          }}
          className="btn btn-brand"
        >
          {connected ? 'Hiện lại' : 'Mở màn hình khách'}
        </button>
      </div>
      {!isBankConfigured() && (
        <div className="pt-3">
          <Note tone="warn">
            Chưa cấu hình tài khoản nhận tiền nên màn thanh toán chưa hiện được mã VietQR.
          </Note>
        </div>
      )}
    </div>
  )
}

function SyncTab() {
  const queue = useOrderStore((state) => state.queue)
  const online = useUiStore((state) => state.online)
  return (
    <>
      <div className="flex items-center gap-3">
        <h2 className="flex-1 text-[17px] font-extrabold">{queue.length} bản ghi chờ gửi</h2>
        {isServerConfigured() && (
          <button
            type="button"
            disabled={!online}
            onClick={() => void flushQueue()}
            className="btn btn-brand"
          >
            Gửi lại ngay
          </button>
        )}
      </div>
      {!isServerConfigured() && (
        <Note tone="warn" className="mt-3">
          Chưa kết nối POS server. Đơn và ca chỉ nằm trên máy này, đừng xóa dữ liệu trình duyệt.
        </Note>
      )}
      <ul className="mt-2 divide-y divide-line">
        {queue.map((record, index) => (
          <li key={record.id} className="flex gap-3 py-2 text-[14px]">
            <span className="w-8 text-muted tabular-nums">{index + 1}</span>
            <b className="min-w-0 flex-1 truncate">
              {record.type === 'order' ? `Đơn ${record.refId}` : 'Ca đã chốt'}
            </b>
            <span className="text-muted">{formatDateTime(record.createdAt)}</span>
            <span className="w-24 text-right">
              {record.status === 'held' ? 'Server chờ' : 'Chờ gửi'}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
