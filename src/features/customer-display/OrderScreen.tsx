import { useEffect, useRef } from 'react'
import logo from '../../assets/logo.png'
import senno from '../../assets/senno.jpg'
import senny from '../../assets/senny.jpg'
import { formatMoney } from '../../lib/money'
import type { DisplaySnapshot } from '../../services/display'

const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_44px_92px_92px_104px] items-center gap-2 px-4'

/** Đang chọn vé: lời chào bên trái, bảng vé bên phải */
export function OrderScreen({ data }: { data: DisplaySnapshot }) {
  const list = useRef<HTMLDivElement>(null)
  // Vé vừa thêm nằm cuối danh sách, luôn cuộn tới để khách thấy
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [data.lines.length])

  const rows = data.lines.map((line) => {
    const gross = Math.max(line.listPrice, line.price) * line.qty
    const net = line.price * line.qty
    return { ...line, gross, net, discount: gross - net }
  })
  const gross = rows.reduce((sum, row) => sum + row.gross, 0)
  const discount = gross - data.total
  return (
    <div className="flex h-full">
      <section className="flex w-[300px] shrink-0 flex-col items-center justify-center border-r border-line bg-linear-to-b from-brand-soft to-white px-6 text-center">
        <div className="flex -space-x-4">
          <img src={senno} alt="" className="size-24 rounded-full shadow-lg ring-3 ring-brand-soft" />
          <img src={senny} alt="" className="size-24 rounded-full shadow-lg ring-3 ring-pink-100" />
        </div>
        <p className="mt-5 text-[23px] font-extrabold text-brand">Chào mừng quý khách!</p>
        <p className="mt-1 text-[16px] text-slate-600">Nhân viên đang chuẩn bị vé cho quý khách.</p>
      </section>

      <section className="flex min-w-0 flex-1 flex-col px-7 py-6">
        <header className="flex items-center gap-3">
          <img src={logo} alt="" className="h-11 w-[55px]" />
          <div className="flex-1">
            <h1 className="text-[16px] font-extrabold tracking-wider text-brand uppercase">
              Đơn hàng của quý khách
            </h1>
            <p className="text-[14px] text-muted">{data.qty} vé · giá vé niêm yết</p>
          </div>
          {!data.online && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[13px] font-bold text-amber-900">
              Đang hoạt động Offline
            </span>
          )}
        </header>
        <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line">
          <div className={`${COLUMNS} bg-brand-soft py-2.5 text-right text-[13px] font-bold text-brand`}>
            <span className="text-left">Tên vé</span>
            <span className="text-center">SL</span>
            <span>Giá gốc</span>
            <span>Được giảm</span>
            <span>Thành tiền</span>
          </div>
          <div ref={list} className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
            {rows.map((row) => (
              <div
                key={row.productId}
                className={`${COLUMNS} border-t border-line py-3 text-right tabular-nums`}
              >
                <span className="text-left text-[18px] leading-tight font-bold">{row.name}</span>
                <span className="text-center text-[21px] font-extrabold text-brand">×{row.qty}</span>
                <span className="text-[15px] text-muted">{formatMoney(row.gross)}</span>
                <span className="text-[15px] font-bold text-orange-700">
                  {row.discount ? `−${formatMoney(row.discount)}` : '—'}
                </span>
                <span className="text-[18px] font-extrabold">{formatMoney(row.net)}</span>
              </div>
            ))}
          </div>
        </div>
        <footer className="mt-4 flex items-end justify-between">
          <div className="text-[16px] text-muted">
            Tổng giá gốc: <b className="text-slate-700 tabular-nums">{formatMoney(gross)}</b>
            {discount > 0 && (
              <div className="font-bold text-orange-700">
                Quý khách tiết kiệm: {formatMoney(discount)}
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="text-[15px] font-bold tracking-wider text-muted">TỔNG THANH TOÁN</div>
            <div className="text-[56px] leading-none font-black text-brand tabular-nums">
              {formatMoney(data.total)}
            </div>
          </div>
        </footer>
      </section>
    </div>
  )
}
