import { QRCodeSVG } from 'qrcode.react'
import type { ReactNode } from 'react'
import { parkInfo } from '../../data/parkInfo'
import { formatMoney, formatNumber } from '../../lib/money'
import { changeOf, methodLabel } from '../../lib/payment'
import { formatDateTime } from '../../lib/time'
import { getCounter } from '../../services/catalog'
import { ticketQrValue } from '../../services/tickets'
import { useOrderStore } from '../../stores/orders'
import { useShiftStore } from '../../stores/shift'
import type { ClosedShift, Order, PrintJob, Ticket } from '../../types'

export function PrintPages({ job }: { job: PrintJob }) {
  const { orders, reprints } = useOrderStore()
  const closed = useShiftStore((state) => state.closed)

  if (job.kind === 'test') {
    return (
      <Page>
        <Head title="TRANG IN THỬ" />
        <p className="text-center">Ă Â Đ Ê Ô Ơ Ư, ắ ằ ẳ ẵ ặ, 160.000đ</p>
        <p className="text-center">{formatDateTime(job.at)}</p>
      </Page>
    )
  }
  if (job.kind === 'handover') {
    const shift = closed.find((item) => item.id === job.refId)
    return shift ? <Handover shift={shift} /> : null
  }
  const order = orders.find((item) => item.id === job.refId)
  if (!order) return null
  if (job.kind === 'reprint') {
    return order.tickets
      .filter((ticket) => job.ticketCodes?.includes(ticket.code))
      .map((ticket) => (
        <TicketPage
          key={ticket.code}
          ticket={ticket}
          order={order}
          reprint={reprints[ticket.code] ?? 0}
        />
      ))
  }
  // Đổi vé: in kèm bill hoàn được ghi cùng lúc
  const refund =
    order.kind === 'SUPPLEMENT' &&
    orders.find(
      (item) =>
        item.kind === 'REFUND' &&
        item.parentId === order.parentId &&
        item.createdAt === order.createdAt,
    )
  return (
    <>
      {refund && <Receipt order={refund} />}
      <Receipt order={order} />
      {order.kind !== 'REFUND' &&
        order.tickets.map((ticket) => (
          <TicketPage key={ticket.code} ticket={ticket} order={order} reprint={0} />
        ))}
    </>
  )
}

const Page = ({ children }: { children: ReactNode }) => (
  <section className="break-after-page px-[3mm] py-[3mm] text-[12px] leading-snug last:break-after-auto">
    {children}
  </section>
)

const Head = ({ title }: { title: string }) => (
  <header className="mb-2 text-center">
    <div className="text-[14px] font-bold">{parkInfo.fullName}</div>
    <div className="text-[11px]">{parkInfo.address}</div>
    <div className="mt-2 text-[16px] font-bold">{title}</div>
  </header>
)

const Row = ({ label, value, bold }: { label: ReactNode; value: ReactNode; bold?: boolean }) => (
  <div className={`flex justify-between gap-2 ${bold ? 'text-[14px] font-bold' : ''}`}>
    <span>{label}</span>
    <span className="text-right tabular-nums">{value}</span>
  </div>
)

const Rule = () => <hr className="my-1.5 border-t border-dashed border-black" />

const RECEIPT_TITLES = { SALE: 'HÓA ĐƠN BÁN VÉ', REFUND: 'PHIẾU HOÀN VÉ', SUPPLEMENT: 'PHIẾU ĐỔI VÉ' }

function Receipt({ order }: { order: Order }) {
  const change = order.tenders.reduce((sum, tender) => sum + changeOf(tender), 0)
  const refund = order.kind === 'REFUND'
  return (
    <Page>
      <Head title={RECEIPT_TITLES[order.kind]} />
      <Row label="Số" value={order.id} />
      {order.parentId && <Row label="Đơn gốc" value={order.parentId} />}
      <Row label="Thời gian" value={formatDateTime(order.createdAt)} />
      <Row label="Quầy" value={getCounter(order.counterId)?.name} />
      <Row label="Thu ngân" value={`${order.cashier.code} ${order.cashier.name}`} />
      {order.approver && <Row label="Người duyệt" value={order.approver.name} />}
      {refund && <Row label="Lý do" value={order.reason} />}
      <Rule />
      {order.lines.map((line) => (
        <div key={`${line.productId}-${line.price}`} className="mb-1">
          <div>{line.name}</div>
          <Row
            label={`${line.qty} × ${formatNumber(line.price)}`}
            value={formatNumber(line.qty * line.price)}
          />
        </div>
      ))}
      <Rule />
      <Row label={refund ? 'TRẢ KHÁCH' : 'TỔNG CỘNG'} value={formatMoney(Math.abs(order.total))} bold />
      {order.tenders
        .filter((tender) => tender.amount !== 0)
        .map((tender, index) => (
          <Row
            key={index}
            label={
              methodLabel(tender.method, tender.staticQr) +
              (tender.pendingReconcile ? ' (chờ đối soát)' : '')
            }
            value={formatMoney(Math.abs(tender.amount))}
          />
        ))}
      {change > 0 && <Row label="Tiền thối" value={formatMoney(change)} />}
      <Rule />
      <p className="text-center">
        {refund ? 'Khách ký nhận tiền hoàn' : 'Cảm ơn quý khách và hẹn gặp lại!'}
      </p>
      {refund && <div className="h-[16mm]" />}
      <p className="text-center text-[11px]">Hotline {parkInfo.hotlines.join(' / ')}</p>
    </Page>
  )
}

function TicketPage({ ticket, order, reprint }: { ticket: Ticket; order: Order; reprint: number }) {
  return (
    <Page>
      <Head title="VÉ VÀO CỔNG / TRÒ CHƠI" />
      <div className="text-center">
        <div className="text-[16px] leading-tight font-bold">{ticket.name}</div>
        <div className="my-1 text-[18px] font-bold tabular-nums">{formatMoney(ticket.price)}</div>
        <QRCodeSVG value={ticketQrValue(ticket)} size={132} className="mx-auto my-2" />
        <div className="text-[14px] font-bold tabular-nums">{ticket.code}</div>
        {reprint > 0 && <div className="font-bold">IN LẠI LẦN {reprint}</div>}
        <div className="mt-1 text-[11px]">
          {getCounter(order.counterId)?.name}, {formatDateTime(order.createdAt)}
        </div>
        <div className="text-[11px]">Đơn {order.id}</div>
      </div>
    </Page>
  )
}

function Handover({ shift }: { shift: ClosedShift }) {
  const { summary } = shift
  return (
    <Page>
      <Head title="BIÊN BẢN BÀN GIAO CA" />
      <Row label="Quầy" value={getCounter(shift.counterId)?.name} />
      <Row label="Thu ngân" value={`${shift.cashier.code} ${shift.cashier.name}`} />
      <Row label="Mở ca" value={formatDateTime(shift.openedAt)} />
      <Row label="Chốt ca" value={formatDateTime(shift.closedAt)} />
      <Row
        label={shift.forced ? 'Chốt hộ bởi' : 'Người chốt'}
        value={`${shift.closedBy.code} ${shift.closedBy.name}`}
      />
      <Rule />
      <Row label="Số đơn" value={summary.orderCount} />
      <Row label="Số vé" value={summary.ticketCount} />
      <Row label="VietQR" value={formatMoney(summary.qr)} />
      <Row label="Trong đó chờ đối soát" value={formatMoney(summary.pendingReconcile)} />
      <Row label="Thẻ / Ví" value={formatMoney(summary.card)} />
      <Row label="Tiền mặt" value={formatMoney(summary.cashIn - summary.cashRefund)} />
      <Row label="DOANH THU" value={formatMoney(summary.revenue)} bold />
      <Rule />
      <Row label="Tiền đầu ca" value={formatMoney(shift.openingCash)} />
      <Row label="Thu tiền mặt" value={formatMoney(summary.cashIn)} />
      <Row label="Hoàn tiền mặt" value={formatMoney(summary.cashRefund)} />
      <Row label="Tiền mặt dự kiến" value={formatMoney(shift.expectedCash)} />
      <Row label="Đếm thực tế" value={formatMoney(shift.countedCash)} />
      <Row label="CHÊNH LỆCH" value={formatMoney(shift.variance)} bold />
      {shift.varianceReason && <p>Lý do: {shift.varianceReason}</p>}
      {shift.varianceApprover && <p>Người duyệt: {shift.varianceApprover.name}</p>}
      <div className="mt-4 mb-[18mm] flex justify-around font-bold">
        <span>Người giao</span>
        <span>Người nhận</span>
      </div>
    </Page>
  )
}
