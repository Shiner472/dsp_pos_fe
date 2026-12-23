import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef } from 'react'
import logo from '../../assets/logo.png'
import { Icon } from '../../components/Icon'
import { formatMoney } from '../../lib/money'
import { changeOf, methodLabel, paidAmount } from '../../lib/payment'
import type { DisplaySnapshot } from '../../services/display'

/** Chưa có tài khoản nhận tiền thì vẽ mã minh họa: quét chỉ ra dòng chữ, không chuyển được tiền */
const SAMPLE_QR = 'MA QR MINH HOA - KHONG DUNG DE CHUYEN TIEN. Vui long hoi nhan vien ban ve.'

/** Đang thu tiền và vừa thu đủ: đơn hàng bên trái, từng lần trả bên phải */
export function PaymentScreen({ data }: { data: DisplaySnapshot }) {
  const list = useRef<HTMLUListElement>(null)
  // Khách không cuộn được: luôn cho thấy lần trả mới nhất
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [data.payments])

  const paid = paidAmount(data.payments)
  const due = Math.max(0, data.total - paid)
  const excess = Math.max(0, paid - data.total)
  const card = data.payments.find((line) => line.method === 'card' && line.status === 'WAIT')
  return (
    <div className="flex h-full">
      <section className="flex w-[49%] shrink-0 flex-col px-7 py-6">
        <header className="flex items-center gap-3">
          <img src={logo} alt="" className="h-11 w-[55px]" />
          <div>
            <h1 className="text-[16px] font-extrabold tracking-wider text-brand uppercase">
              Đơn hàng của quý khách
            </h1>
            <p className="text-[14px] text-muted">{data.qty} vé</p>
          </div>
        </header>
        <div className="no-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto">
          {data.lines.map((line) => (
            <div
              key={line.productId}
              className="flex items-baseline gap-2 border-b border-slate-200 py-2.5 text-[18px]"
            >
              <b className="min-w-0 flex-1 leading-tight">{line.name}</b>
              <span className="min-w-9 font-extrabold text-brand">×{line.qty}</span>
              <span className="min-w-[110px] text-right font-extrabold tabular-nums">
                {formatMoney(line.price * line.qty)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 text-[15px] font-bold text-muted">TỔNG ĐƠN HÀNG</div>
        <div className="text-[52px] leading-tight font-black text-brand tabular-nums">
          {formatMoney(data.total)}
        </div>
      </section>

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-brand-soft px-7 py-6">
        <div className="flex h-8 items-center justify-between">
          <h2 className="text-[16px] font-extrabold tracking-wider text-brand">THANH TOÁN</h2>
          {!data.online && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[13px] font-bold text-amber-900">
              Đang hoạt động Offline
            </span>
          )}
        </div>
        <ul ref={list} className="no-scrollbar min-h-0 shrink overflow-y-auto">
          {data.payments.map((line, index) => {
            const done = line.status === 'OK'
            const change = done ? changeOf(line) : 0
            return (
              <li
                key={line.id}
                className={`mt-2 flex items-center gap-2.5 rounded-2xl border-2 bg-white px-3.5 py-2.5 ${
                  done ? 'border-emerald-400' : 'border-amber-300'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[18px] font-bold">{methodLabel(line.method, line.staticQr)}</div>
                  <div className="text-[13px] text-muted">
                    Lần {index + 1}
                    {change > 0 && (
                      <>
                        {' '}
                        · đưa {formatMoney(line.given)} ·{' '}
                        <b className="whitespace-nowrap text-ink">thối {formatMoney(change)}</b>
                      </>
                    )}
                  </div>
                </div>
                <b className="text-[20px] font-extrabold tabular-nums">{formatMoney(line.amount)}</b>
                <span
                  className={`rounded-full px-2.5 py-1 text-[12px] font-extrabold whitespace-nowrap ${
                    done ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-950'
                  }`}
                >
                  {done ? 'Đã thanh toán' : 'Chờ thanh toán'}
                </span>
              </li>
            )
          })}
        </ul>
        <div className="mt-3 flex justify-between text-[19px] font-bold">
          <span>Đã thanh toán</span>
          <span className="text-brand tabular-nums">{formatMoney(paid)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-[19px] font-bold">
          <span>{excess ? 'Trả lại quý khách' : 'Còn lại'}</span>
          <span
            className={`text-[26px] font-black tabular-nums ${due || excess ? 'text-amber-800' : 'text-brand'}`}
          >
            {formatMoney(excess || due)}
          </span>
        </div>

        {data.qr && (
          <div className="mt-3 flex shrink-0 items-center gap-4 rounded-2xl border-3 border-warn bg-white p-3">
            <QRCodeSVG
              value={data.qr.payload ?? SAMPLE_QR}
              size={card ? 160 : 210}
              fgColor="#053a1f"
              className="shrink-0"
            />
            <div>
              <div className="text-[16px] text-muted">
                {data.qr.isStatic
                    ? 'Quét mã QR tĩnh, tự nhập số tiền'
                    : 'Quét mã để thanh toán'}
              </div>
              <div className="text-[32px] leading-tight font-black text-brand tabular-nums">
                {formatMoney(data.qr.amount)}
              </div>
              {!data.qr.payload && (
                <div className="mt-1 text-[14px] font-bold text-danger">
                  Mã minh họa, chưa dùng để chuyển tiền
                </div>
              )}
              {due > data.qr.amount && (
                <div className="mt-1 text-[14px] font-bold text-amber-800">
                  Còn lại sau lần này: {formatMoney(due - data.qr.amount)}
                </div>
              )}
            </div>
          </div>
        )}
        {card && (
          <div className="mt-3 shrink-0 rounded-2xl border-3 border-warn bg-white px-4 py-3 text-[18px] font-extrabold">
            Mời quý khách chạm / cà thẻ hoặc ví · {formatMoney(card.amount)}
          </div>
        )}
        {data.phase === 'done' && (
          <div className="mt-3 flex shrink-0 items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-3.5 text-[21px] font-extrabold text-white">
            <Icon name="check" className="size-7 shrink-0" />
            Đã thanh toán đủ · Cảm ơn quý khách!
          </div>
        )}
      </section>
    </div>
  )
}
