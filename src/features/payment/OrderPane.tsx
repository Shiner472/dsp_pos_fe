import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Note } from '../../components/Note'
import { useSwipeLeft } from '../../hooks/useSwipeLeft'
import { formatMoney } from '../../lib/money'
import { paidAmount } from '../../lib/payment'
import { isCartLocked, useSellStore } from '../../stores/sell'
import type { CartItem } from '../../types'
import { PaymentPanel } from './PaymentPanel'
import { PriceDialog } from './PriceDialog'

export function OrderPane() {
  const { items, priceChanged, dismissPriceChange } = useSellStore()
  const locked = useSellStore(isCartLocked)
  const paid = useSellStore((state) => paidAmount(state.payment?.lines ?? []))
  const [pricing, setPricing] = useState<CartItem | null>(null)
  return (
    <aside
      data-kb-zone="order"
      aria-label="Đơn hàng"
      className="flex w-[480px] shrink-0 flex-col border-l border-line bg-white"
    >
      {priceChanged && (
        <div className="p-2 pb-0">
          <Note tone="warn" className="flex items-center gap-2">
            <span className="flex-1">
              <b>Giá đã thay đổi.</b> Giỏ hàng đã tính lại, báo lại khách trước khi thu tiền.
            </span>
            <button type="button" onClick={dismissPriceChange} className="btn btn-warn px-3">
              Đã hiểu
            </button>
          </Note>
        </div>
      )}
      {paid > 0 && (
        <p className="shrink-0 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-[14px] font-extrabold text-amber-900">
          Đã thu tạm: <span className="tabular-nums">{formatMoney(paid)}</span>
        </p>
      )}
      <div className="min-h-[104px] flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-[15px] text-muted">
            Chạm vào thẻ vé bên trái để thêm vào đơn.
          </div>
        ) : (
          items.map((item) => (
            <CartRow
              key={item.productId}
              item={item}
              locked={locked}
              onPrice={() => setPricing(item)}
            />
          ))
        )}
      </div>
      <PaymentPanel />
      {pricing && <PriceDialog item={pricing} onClose={() => setPricing(null)} />}
    </aside>
  )
}

function CartRow({
  item,
  locked,
  onPrice,
}: {
  item: CartItem
  locked: boolean
  onPrice: () => void
}) {
  const setQty = useSellStore((state) => state.setQty)
  const swipe = useSwipeLeft(() => setQty(item.productId, 0), !locked)
  return (
    <div className="relative overflow-hidden border-b border-line bg-danger">
      <span className="absolute inset-y-0 right-4 flex items-center text-[14px] font-bold text-white">
        Xóa
      </span>
      <div
        {...swipe.handlers}
        style={{ transform: `translateX(${swipe.offset}px)`, touchAction: 'pan-y' }}
        className="relative flex min-h-[60px] items-center gap-1 bg-white py-1 pr-1 pl-3"
      >
        <div className="min-w-0 flex-1">
          <div className="text-[15px] leading-tight font-bold">{item.name}</div>
          <button
            type="button"
            disabled={locked}
            onClick={onPrice}
            aria-label={`Sửa giá ${item.name}`}
            className="flex min-h-8 items-center gap-1 text-[13px] text-muted tabular-nums"
          >
            {item.overridden && (
              <s className="text-slate-400">{formatMoney(item.listPrice)}</s>
            )}
            <span className={item.overridden ? 'font-bold text-amber-700' : ''}>
              {formatMoney(item.price)}/vé
            </span>
            {!locked && <Icon name="edit" className="size-3.5" />}
          </button>
        </div>
        <button
          type="button"
          disabled={locked}
          onClick={() => setQty(item.productId, item.qty - 1)}
          aria-label={`Bớt ${item.name}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-slate-300 disabled:opacity-35"
        >
          <Icon name="minus" />
        </button>
        <span className="w-8 text-center text-[17px] font-extrabold tabular-nums">{item.qty}</span>
        <button
          type="button"
          disabled={locked}
          onClick={() => setQty(item.productId, item.qty + 1)}
          aria-label={`Thêm ${item.name}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:opacity-35"
        >
          <Icon name="plus" />
        </button>
        <span className="w-[92px] text-right text-[15px] font-extrabold tabular-nums">
          {formatMoney(item.price * item.qty)}
        </span>
        <button
          type="button"
          disabled={locked}
          onClick={() => setQty(item.productId, 0)}
          aria-label={`Xóa ${item.name}`}
          className="flex size-11 shrink-0 items-center justify-center text-danger disabled:opacity-35"
        >
          <Icon name="trash" />
        </button>
      </div>
    </div>
  )
}
