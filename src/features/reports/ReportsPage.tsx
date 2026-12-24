import { useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import { Icon } from '../../components/Icon'
import { TextInput } from '../../components/TextInput'
import { parkInfo } from '../../data/parkInfo'
import { downloadExcel } from '../../lib/excel'
import { formatMoney, formatNumber, moneyInWords } from '../../lib/money'
import { refundReport, salesReport, type RefundFilter, type ReportFilter } from '../../lib/reports'
import { dateKey, formatDate, formatDateTime } from '../../lib/time'
import { listStaff } from '../../services/auth'
import { getCounter, getZone, listAreaCounters, listAreaZones } from '../../services/catalog'
import { useOrderStore } from '../../stores/orders'
import { useSessionStore } from '../../stores/session'
import { useTerminalStore } from '../../stores/terminal'
import { toast } from '../../stores/ui'
import { ParkHead, ReportTableView, Signatures, type ReportTable } from './ReportSheet'

type Tab = 'sales' | 'refund'

interface Criteria extends ReportFilter {
  orderQuery: string
  useTime: boolean
  zoneId: string
  /** Hàng đầu của Bảng kê: tra theo giờ trong một ngày */
  day: string
  dayFromTime: string
  dayToTime: string
  dayPart: RefundFilter['dayPart']
}

const BUTTON = 'btn text-white'

export function ReportsPage() {
  const orders = useOrderStore((state) => state.orders)
  const employee = useSessionStore((state) => state.supervisor ?? state.employee)
  const counterId = useTerminalStore((state) => state.counterId) ?? ''
  const isGate = getZone(getCounter(counterId)?.zoneId)?.isGate
  // Chỉ xem dữ liệu của khu có quầy đang chọn
  const areaCounters = listAreaCounters(counterId)
  const area = new Set(areaCounters.map((counter) => counter.id))
  const areaOrders = orders.filter((order) => area.has(order.counterId))
  const [tab, setTab] = useState<Tab>('sales')
  const [draft, setDraft] = useState<Criteria>(() => ({
    fromDate: dateKey(),
    toDate: dateKey(),
    fromTime: '00:00',
    toTime: '23:59',
    ticketName: '',
    counterId,
    cashierCode: '',
    orderQuery: '',
    useTime: false,
    zoneId: '',
    day: dateKey(),
    dayFromTime: '00:00',
    dayToTime: '23:59',
    dayPart: '',
  }))
  const [filter, setFilter] = useState(draft)
  const [preview, setPreview] = useState(false)
  const paper = useRef<HTMLDivElement>(null)

  const refund = tab === 'refund'
  const salesTitle = isGate ? 'Bảng kê bán vé' : 'Bảng kê bán vé lẻ'
  const title = refund ? 'Báo cáo hoàn vé' : salesTitle
  const print = useReactToPrint({
    contentRef: paper,
    documentTitle: `${title} ${filter.fromDate}`,
    pageStyle: `@page { size: A4${refund ? ' landscape' : ''}; margin: 10mm }`,
  })

  const sales = salesReport(areaOrders, filter)
  const refunds = refundReport(areaOrders, filter, {
    useTime: filter.useTime,
    orderQuery: filter.orderQuery,
    zoneCounterIds: filter.zoneId
      ? areaCounters
          .filter((counter) => counter.zoneId === filter.zoneId)
          .map((counter) => counter.id)
      : null,
    dayPart: filter.dayPart,
  })
  const zoneName = (id: string) =>
    `${parkInfo.fullName} · ${getZone(getCounter(id)?.zoneId)?.name ?? ''}`
  const table: ReportTable = refund
    ? {
        head: [
          'STT',
          'Ngày Hóa Đơn',
          'Số Vé',
          'Mã Biên Lai',
          'Loại Vé',
          'Giá',
          'Giảm Giá Trên Vé',
          'Giảm Giá Trên HĐ',
          'Số Tiền Hoàn',
          'Thu Ngân',
          'Thời Gian Hoàn Vé',
          'Quầy Vé',
          'Điểm Bán Vé',
        ],
        align: ['c', 'l', 'l', 'l', 'l', 'r', 'r', 'r', 'r', 'l', 'l', 'l', 'l'],
        rows: refunds.rows.map((row, index) => [
          index + 1,
          formatDate(row.soldAt),
          row.code,
          row.orderId,
          row.name,
          formatNumber(row.listPrice),
          formatNumber(row.discount),
          0,
          formatNumber(row.amount),
          row.cashier,
          formatDateTime(row.at),
          getCounter(row.counterId)?.name ?? '',
          zoneName(row.counterId),
        ]),
        footSpan: 5,
        foot: [
          formatNumber(refunds.listPrice),
          formatNumber(refunds.discount),
          0,
          formatNumber(refunds.amount),
          '',
          '',
          '',
          '',
        ],
        empty: 'Chưa có vé hoàn trong kỳ',
      }
    : {
        head: ['STT', 'Tên thẻ', 'Đơn giá', 'Vé hoàn', 'Thực bán', 'Thành tiền'],
        align: ['c', 'l', 'r', 'r', 'r', 'r'],
        rows: sales.rows.map((row, index) => [
          index + 1,
          row.name,
          formatNumber(row.price),
          row.refunded ? -row.refunded : 0,
          row.net,
          formatNumber(row.amount),
        ]),
        footSpan: 3,
        foot: [sales.refunded ? -sales.refunded : 0, sales.net, formatNumber(sales.amount)],
        empty: 'Chưa có vé bán trong kỳ',
      }
  const names = [...new Set(areaOrders.flatMap((order) => order.tickets.map((t) => t.name)))].sort(
    (a, b) => a.localeCompare(b, 'vi'),
  )
  const day = (date: string) => formatDate(`${date}T00:00`)
  const period =
    refund && !filter.useTime
      ? `Từ ngày ${day(filter.fromDate)} đến ngày ${day(filter.toDate)}`
      : `Từ ${filter.fromTime} ngày ${day(filter.fromDate)} đến ${filter.toTime} ngày ${day(filter.toDate)}`
  const place = filter.counterId ? (getCounter(filter.counterId)?.name ?? '') : 'Tất cả quầy'
  const seller =
    listStaff().find((staff) => staff.code === filter.cashierCode)?.name ?? 'Tất cả'
  const author = employee ? `${employee.name} (${employee.code})` : ''
  const now = new Date()
  const signDate = `Ngày ${formatDate(now).replace('/', ' Tháng ').replace('/', ' Năm ')}`
  const meta = (
    <>
      <div>Thời gian in: {formatDateTime(now)}</div>
      <div>Người in báo cáo: {author}</div>
    </>
  )

  const change = (patch: Partial<Criteria>) => setDraft({ ...draft, ...patch })
  const search = () => {
    if (!draft.fromDate || !draft.toDate || draft.fromDate > draft.toDate) {
      return toast('Khoảng ngày chưa đúng', 'error')
    }
    setFilter(draft)
  }
  const searchDay = () => {
    if (!draft.day) return toast('Chưa chọn ngày', 'error')
    setFilter({
      ...draft,
      fromDate: draft.day,
      toDate: draft.day,
      fromTime: draft.dayFromTime,
      toTime: draft.dayToTime,
    })
  }
  const exportExcel = () =>
    downloadExcel(`${title} ${filter.fromDate}`, `${title}. ${period}. ${place}`, table.head, [
      ...table.rows,
      ['Tổng cộng', ...Array<string>(table.footSpan - 1).fill(''), ...table.foot],
    ])

  const dateInput = (label: string, key: 'fromDate' | 'toDate' | 'day') => (
    <Field label={label}>
      <PickerInput
        type="date"
        label={label}
        value={draft[key]}
        shown={draft[key] ? formatDate(`${draft[key]}T00:00`) : 'dd/mm/yyyy'}
        onChange={(value) => change({ [key]: value })}
      />
    </Field>
  )
  const timeInput = (
    label: string,
    key: 'fromTime' | 'toTime' | 'dayFromTime' | 'dayToTime',
    fallback: string,
  ) => (
    <Field label={label}>
      <PickerInput
        type="time"
        label={label}
        value={draft[key]}
        shown={draft[key]}
        onChange={(value) => change({ [key]: value || fallback })}
      />
    </Field>
  )
  const select = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    options: [string, string][],
  ) => (
    <Field label={label}>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="field">
        {options.map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  )
  const ticketSelect = select('Loại vé', draft.ticketName, (ticketName) => change({ ticketName }), [
    ['', 'Tất cả loại vé'],
    ...names.map((name): [string, string] => [name, name]),
  ])
  const counterSelect = select('Quầy vé', draft.counterId, (id) => change({ counterId: id }), [
    ['', 'Tất cả quầy'],
    ...areaCounters.map((counter): [string, string] => [counter.id, counter.name]),
  ])
  const staffSelect = (label: string, all: string) =>
    select(label, draft.cashierCode, (cashierCode) => change({ cashierCode }), [
      ['', all],
      ...listStaff().map((staff): [string, string] => [staff.code, `${staff.code} · ${staff.name}`]),
    ])
  const searchButtons = (
    <>
      <button type="button" onClick={search} className={`${BUTTON} bg-blue-600`}>
        TÌM KIẾM
      </button>
      <button type="button" onClick={exportExcel} className={`${BUTTON} bg-green-700`}>
        Xuất Excel
      </button>
    </>
  )
  const printButton = (
    <button type="button" onClick={() => print()} className={`${BUTTON} bg-brand-deep`}>
      <Icon name="printer" />
      In báo cáo
    </button>
  )

  const sheet = (
    <div className="bg-white text-black">
      <div className="flex justify-between gap-4">
        <ParkHead />
        <div className="text-right text-[13px]">{meta}</div>
      </div>
      <h1 className="mt-3 text-center text-[22px] font-bold uppercase">{title}</h1>
      <p className="text-center text-[13px]">{period}</p>
      <div className="mt-2 mb-2 text-[13px]">
        <div>
          Quầy vé: <b>{place}</b>
        </div>
        {!refund && (
          <div>
            Họ tên người bán: <b>{seller}</b>
          </div>
        )}
      </div>
      <ReportTableView table={table} />
      {refund ? (
        <>
          <p className="mt-3 text-right text-[13px] italic">{signDate}</p>
          <Signatures author={author} />
        </>
      ) : (
        <>
          <p className="mt-2 text-[13px]">
            Bằng chữ: <i>{moneyInWords(sales.amount)}</i>
          </p>
          <div className="mt-3 break-inside-avoid">
            <p className="text-right text-[13px] italic">{signDate}</p>
            <Signatures author={author} />
          </div>
        </>
      )}
    </div>
  )

  return (
    <div className="flex min-w-0 flex-1">
      <nav className="flex w-[156px] shrink-0 flex-col gap-1 border-r border-line bg-white px-2 py-2.5">
        <div className="px-1.5 py-1.5 text-[15px] font-bold text-brand">Báo cáo</div>
        {(['sales', 'refund'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-11 rounded-[10px] px-2.5 py-1.5 text-left text-[14px] leading-tight font-bold ${
              tab === id ? 'bg-brand text-white' : 'text-slate-700'
            }`}
          >
            {id === 'sales' ? salesTitle : 'Báo cáo hoàn vé'}
          </button>
        ))}
      </nav>
      <div className="min-w-0 flex-1 overflow-y-auto p-3">
        <div className="card p-3.5">
          <div className="flex items-start justify-between gap-3">
            <ParkHead />
            <div className="text-right text-[13.5px]">
              {meta}
              <div className="mt-1.5 flex justify-end gap-2">
                <button type="button" onClick={() => setPreview(true)} className="btn btn-plain">
                  Xem bản in
                </button>
                {printButton}
              </div>
            </div>
          </div>
          <h1 className="mt-2 mb-3 text-center text-[24px] font-bold uppercase">{title}</h1>
          {!refund && (
            <div className="mb-3 flex flex-col gap-4 rounded-[10px] border border-slate-300 p-3 [&_.field]:px-1.5! [&_.field]:text-[13.5px]! [&_label]:w-auto">
              <div className="flex items-start gap-1.5">
                <div className="min-w-0 flex-1">{ticketSelect}</div>
                <div className="min-w-0 flex-[1.15]">{counterSelect}</div>
                <div className="min-w-0 flex-1">{staffSelect('Tài khoản', 'Tất cả')}</div>
                <div className="w-[82px]">{timeInput('Từ giờ', 'dayFromTime', '00:00')}</div>
                <div className="w-[82px]">{timeInput('Tới giờ', 'dayToTime', '23:59')}</div>
                <div className="w-[126px] pt-[22px]">
                  <PickerInput
                    type="date"
                    label="Ngày"
                    value={draft.day}
                    shown={draft.day ? formatDate(`${draft.day}T00:00`) : 'dd/mm/yyyy'}
                    onChange={(value) => change({ day: value })}
                  />
                </div>
                <div className="flex w-[92px] flex-col gap-2 pt-[22px]">
                  <button type="button" onClick={searchDay} className={`${BUTTON} bg-blue-600 px-2!`}>
                    Tìm kiếm
                  </button>
                  <button type="button" onClick={exportExcel} className={`${BUTTON} bg-green-700 px-2!`}>
                    Xuất Excel
                  </button>
                </div>
              </div>
              <div className="flex items-end gap-3">
                <div className="w-[94px]">{timeInput('Từ giờ', 'fromTime', '00:00')}</div>
                <div className="w-[94px]">{timeInput('Tới giờ', 'toTime', '23:59')}</div>
                <div className="w-[170px]">{dateInput('Từ ngày', 'fromDate')}</div>
                <div className="w-[170px]">{dateInput('Tới ngày', 'toDate')}</div>
                <button type="button" onClick={search} className={`${BUTTON} bg-blue-600`}>
                  Xem theo chu kỳ
                </button>
              </div>
            </div>
          )}
          {refund && (
          <div className="mb-3 rounded-[10px] border border-slate-300 p-3">
            <div className="mb-2 text-[13px] font-bold tracking-widest text-blue-600">TÌM KIẾM</div>
            <div className="flex flex-wrap items-end gap-x-3.5 gap-y-2.5">
              {dateInput('Từ ngày', 'fromDate')}
              {dateInput('Đến ngày', 'toDate')}
              {timeInput('Từ giờ', 'fromTime', '00:00')}
              {timeInput('Đến giờ', 'toTime', '23:59')}
                  {select(
                    'Điều kiện',
                    draft.useTime ? 'time' : 'day',
                    (value) => change({ useTime: value === 'time' }),
                    [
                      ['day', 'Theo ngày'],
                      ['time', 'Theo ngày và giờ'],
                    ],
                  )}
                  <Field label="Mã biên lai">
                    <TextInput
                      mode="code"
                      label="Mã biên lai"
                      value={draft.orderQuery}
                      onChange={(orderQuery) => change({ orderQuery })}
                      onEnter={search}
                    />
                  </Field>
                  {ticketSelect}
                  {select('Điểm bán vé', draft.zoneId, (zoneId) => change({ zoneId }), [
                    ['', 'Tất cả điểm bán vé'],
                    ...listAreaZones(counterId).map((zone): [string, string] => [zone.id, zone.name]),
                  ])}
                  {counterSelect}
                  {select(
                    'Thời gian hoàn vé',
                    draft.dayPart,
                    (value) => change({ dayPart: value as Criteria['dayPart'] }),
                    [
                      ['', 'Cả ngày'],
                      ['am', 'Buổi sáng (trước 12:00)'],
                      ['pm', 'Buổi chiều (12:00–18:00)'],
                      ['ev', 'Buổi tối (từ 18:00)'],
                    ],
                  )}
                  {staffSelect('Thu ngân', 'Tất cả thu ngân')}
                  {searchButtons}
            </div>
          </div>
          )}
          {!refund && (
            <div className="rounded-t-lg bg-blue-600 px-3.5 py-2.5 text-[16px] font-bold text-white">
              {title}
            </div>
          )}
          <ReportTableView table={table} />
          {refund ? (
            <>
              <p className="mt-3 text-right text-[14px] italic">{signDate}</p>
              <Signatures author={author} />
            </>
          ) : (
            <p className="mt-2 text-[14px]">Bằng chữ: {moneyInWords(sales.amount)}</p>
          )}
          {!refund && sales.pending !== 0 && (
            <p className="mt-1 text-[13px] text-amber-800">
              Trong đó {formatMoney(sales.pending)} chuyển khoản chờ đối soát, chưa tính vào doanh
              thu ca.
            </p>
          )}
          <p className="mt-2 text-[12px] text-muted">Báo cáo chỉ gồm giao dịch lưu trên máy này.</p>
        </div>
      </div>
      {preview && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/95">
          <div className="flex items-center gap-2.5 px-4 py-2.5 text-white">
            <b className="flex-1 text-[14px]">
              Bản xem trước khi in · {title} · A4{refund ? ' ngang' : ''}
            </b>
            {printButton}
            <button type="button" onClick={() => setPreview(false)} className={`${BUTTON} bg-slate-600`}>
              Đóng
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto pb-6">
            <div
              className={`mx-auto bg-white ${
                refund ? 'min-h-[794px] w-[1123px] px-12 py-10' : 'min-h-[1123px] w-[794px] p-14'
              }`}
              style={{ zoom: Math.min(1, (window.innerWidth - 48) / (refund ? 1123 : 794)) }}
            >
              {sheet}
            </div>
          </div>
        </div>
      )}
      <div className="hidden">
        <div ref={paper}>{sheet}</div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="w-[138px]">
      <span className="mb-1 block text-[12px] font-bold text-slate-600">{label}</span>
      {children}
    </label>
  )
}

/** Ô ngày giờ luôn hiện dd/mm/yyyy và 24 giờ, không theo ngôn ngữ của máy; chạm để mở bộ chọn */
function PickerInput({
  type,
  label,
  value,
  shown,
  onChange,
}: {
  type: 'date' | 'time'
  label: string
  value: string
  shown: string
  onChange: (value: string) => void
}) {
  return (
    <span className="relative block">
      <span aria-hidden className="field flex items-center justify-between gap-1 tabular-nums">
        {shown}
        {type === 'date' && <Icon name="calendar" className="size-4 shrink-0 text-slate-500" />}
      </span>
      <input
        type={type}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => event.currentTarget.showPicker?.()}
        className="absolute inset-0 w-full cursor-pointer opacity-0"
      />
    </span>
  )
}
