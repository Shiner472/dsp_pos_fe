import { formatMoney } from '../lib/money'
import { formatTime } from '../lib/time'
import { dismissPaidNotice, dismissToast, useUiStore } from '../stores/ui'
import { Icon } from './Icon'

/** Thẻ báo thanh toán VietQR thành công, góc phải dưới header */
function PaidToast() {
  const notice = useUiStore((state) => state.paidNotice)
  return (
    <div className="w-full empty:hidden" aria-live="polite">
      {notice && (
        <div className="flex animate-pop items-center gap-3.5 rounded-2xl border-2 border-emerald-600 bg-white py-3 pr-2 pl-4 shadow-2xl">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Icon name="check" className="size-7" />
          </span>
          <div className="min-w-0 flex-1 leading-snug">
            <div className="text-[14px] font-extrabold text-brand">Thanh toán thành công · VietQR</div>
            <div className="text-[26px] leading-tight font-black tabular-nums">
              +{formatMoney(notice.amount)}
            </div>
            <div className="text-[13px] text-muted">
              {notice.byBank ? 'Ngân hàng báo tiền đã vào tài khoản' : 'Đã xác nhận nhận tiền · chờ đối soát'}
            </div>
            <div className="text-[13px] text-muted">
              {notice.orderId && `Đơn #${notice.orderId} · `}
              {formatTime(notice.at)}
            </div>
          </div>
          <button
            type="button"
            onClick={dismissPaidNotice}
            aria-label="Đóng thông báo thanh toán"
            className="pointer-events-auto flex size-11 shrink-0 items-center justify-center self-start text-muted"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}

export function Toasts() {
  const toasts = useUiStore((state) => state.toasts)
  // Cột bên phải, cho chạm xuyên qua để không chặn nút bên dưới
  return (
    <div className="pointer-events-none fixed top-[72px] right-3 z-70 flex w-[360px] flex-col items-end gap-2">
      <PaidToast />
      <div className="flex w-full flex-col gap-2" aria-live="polite">
        {toasts.map(({ id, text, tone, detail }) => {
          const error = tone === 'error'
          return (
            <div
              key={id}
              className={`flex min-h-14 animate-pop items-center gap-3 rounded-2xl py-2 pr-2 pl-3 shadow-2xl border-2 bg-white text-ink border-l-[8px] ${error ? 'border-danger' : 'border-emerald-600'}`}
            >
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-full ${error ? 'bg-rose-100 text-danger' : 'bg-emerald-100 text-emerald-700'}`}
              >
                <Icon name={error ? 'close' : 'check'} className="size-6" />
              </span>
              <div className="min-w-0 flex-1 leading-snug">
                <div className="text-[15px] font-extrabold">{text}</div>
                {detail && <div className="text-[13px] text-muted">{detail}</div>}
              </div>
              {error && (
                <button
                  type="button"
                  onClick={() => dismissToast(id)}
                  aria-label="Đóng thông báo"
                  className="pointer-events-auto flex size-11 shrink-0 items-center justify-center rounded-xl"
                >
                  <Icon name="close" className="size-4" />
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
