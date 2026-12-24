export type CategoryId =
  | 'gate'
  | 'xedien'
  | 'bangdang'
  | 'thuycung'
  | 'package'
  | 'combo'
  | 'happykids'
  | 'surcharge'
  | 'combo_lt'
  | 'fitness'
  | 'thrill'
  | 'tech'
  | 'kids'
  | 'sight'
  | 'service'

export interface Category {
  id: CategoryId
  label: string
  /** Biến màu CSS khai báo trong index.css */
  color: string
}

export interface Product {
  id: string
  categoryId: CategoryId
  name: string
  price: number
}

export interface CounterZone {
  id: string
  name: string
  color: string
  /** Quầy cổng dùng "Bảng kê bán vé", quầy trò chơi dùng "Bảng kê bán vé lẻ" */
  isGate: boolean
}

export interface Counter {
  id: string
  name: string
  zoneId: string
  /** Số máy 3 chữ số, dùng để sinh số vé */
  terminalNo: number
  /** Danh sách vé được cấu hình cho quầy; null là chưa cấu hình */
  catalogId: string | null
}

export type Permission =
  | 'pos.approve'
  | 'pos.shift.close'
  | 'pos.shift.close.self'
  | 'pos.data_transfer'
  | 'pos.terminal.setup'

export interface Employee {
  code: string
  name: string
  role: 'cashier' | 'lead'
  permissions: Permission[]
}

export type StaffRef = Pick<Employee, 'code' | 'name'>

export type TenderMethod = 'cash' | 'qr' | 'card'
export type PaymentLineStatus = 'EDIT' | 'WAIT' | 'OK'

export interface Tender {
  method: TenderMethod
  amount: number
  /** Tiền khách đưa; với hình thức khác tiền mặt thì bằng amount */
  given: number
  /** ISO, thời điểm xác nhận */
  at: string
  staticQr: boolean
  /** Chưa có xác nhận từ ngân hàng: không tính vào doanh thu */
  pendingReconcile: boolean
  /** Mã chuẩn chi trên biên lai máy cà thẻ */
  approvalCode?: string
}

export interface PaymentLine extends Omit<Tender, 'at'> {
  id: number
  status: PaymentLineStatus
  at: string | null
  /** Nhân viên đã tự sửa số tiền: không tự chia lại */
  amountEdited: boolean
  givenEdited: boolean
  /** Đợt thu đã đủ tiền mà lần trả này thuộc về */
  batch?: number
}

export interface CartItem {
  productId: string
  categoryId: CategoryId
  name: string
  listPrice: number
  price: number
  qty: number
  /** Đã sửa giá (có người duyệt): không cập nhật theo bảng giá mới */
  overridden: boolean
}

export interface OrderLine {
  productId: string
  name: string
  price: number
  listPrice: number
  qty: number
}

export interface Ticket {
  code: string
  name: string
  price: number
}

export type OrderKind = 'SALE' | 'REFUND' | 'SUPPLEMENT'

export interface Order {
  id: string
  kind: OrderKind
  parentId: string | null
  /** Chống ghi trùng: mỗi lần thanh toán chỉ sinh đúng một đơn */
  paymentId: string | null
  shiftId: string
  counterId: string
  createdAt: string
  cashier: StaffRef
  approver: StaffRef | null
  reason: string
  lines: OrderLine[]
  tickets: Ticket[]
  /** Âm với bill hoàn */
  total: number
  tenders: Tender[]
}

export interface Shift {
  id: string
  counterId: string
  cashier: StaffRef
  openedAt: string
  openingCash: number
}

export interface ClosedShift extends Shift {
  closedAt: string
  closedBy: StaffRef
  forced: boolean
  expectedCash: number
  countedCash: number
  variance: number
  varianceReason: string
  varianceApprover: StaffRef | null
  summary: ShiftSummary
}

export interface ShiftSummary {
  orderCount: number
  ticketCount: number
  /** Đã trừ hoàn, không gồm khoản chờ đối soát */
  revenue: number
  cashIn: number
  cashRefund: number
  qr: number
  card: number
  pendingReconcile: number
}

export interface AuditEntry {
  id: string
  at: string
  action: string
  detail: string
  reason: string
  actor: StaffRef | null
  approver: StaffRef | null
}

export interface ExchangeDraft {
  parentId: string
  tickets: Ticket[]
  amount: number
  approver: StaffRef
}

export interface SyncRecord {
  id: string
  type: 'order' | 'shift'
  refId: string
  createdAt: string
  /** held: server trả "pending", hàng đợi dừng tại đây */
  status: 'queued' | 'held'
}

export type PrintJobStatus = 'waiting' | 'printing' | 'sent' | 'error' | 'makeup'

export interface PrintJob {
  id: string
  kind: 'order' | 'reprint' | 'handover' | 'test'
  label: string
  at: string
  status: PrintJobStatus
  priority: boolean
  /** Mã đơn hoặc mã ca, tùy kind */
  refId: string
  ticketCodes?: string[]
}

/** Một đợt thu đủ tiền: những vé đợt đó trả cho, theo mã vé */
export interface PaymentBatch {
  id: number
  tickets: Record<string, number>
}
