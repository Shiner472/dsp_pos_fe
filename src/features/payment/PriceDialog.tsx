import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Dialog } from '../../components/Dialog'
import { MoneyInput } from '../../components/MoneyInput'
import { PinDialog } from '../../components/PinDialog'
import { ReasonPicker } from '../../components/ReasonPicker'
import { formatMoney } from '../../lib/money'
import { audit } from '../../stores/audit'
import { useSellStore } from '../../stores/sell'
import { toast } from '../../stores/ui'
import type { CartItem } from '../../types'

const REASONS = ['Khách đoàn', 'Chương trình ưu đãi', 'Giá niêm yết sai', 'Khác']

const schema = z.object({
  price: z.number().int().positive('Nhập giá mới'),
  reason: z.string().min(1, 'Chọn lý do'),
})
type PriceForm = z.infer<typeof schema>

export function PriceDialog({ item, onClose }: { item: CartItem; onClose: () => void }) {
  const [draft, setDraft] = useState<PriceForm | null>(null)
  const { control, handleSubmit, setError, formState } = useForm<PriceForm>({
    resolver: zodResolver(schema),
    defaultValues: { price: item.price, reason: '' },
  })

  if (draft) {
    return (
      <PinDialog
        title="Duyệt sửa giá"
        permission="pos.approve"
        info={
          <>
            {item.name}: {formatMoney(item.price)} → <b>{formatMoney(draft.price)}</b>. Lý do:{' '}
            {draft.reason}
          </>
        }
        onClose={onClose}
        onApproved={(approver) => {
          useSellStore.getState().overridePrice(item.productId, draft.price)
          audit(
            'Sửa giá vé',
            `${item.name}: ${formatMoney(item.price)} → ${formatMoney(draft.price)}`,
            { reason: draft.reason, approver },
          )
          toast(`Đã sửa giá ${item.name}`)
          onClose()
        }}
      />
    )
  }
  const error = formState.errors.price?.message ?? formState.errors.reason?.message
  return (
    <Dialog
      title="Sửa giá vé"
      subtitle={`${item.name} · giá niêm yết ${formatMoney(item.listPrice)}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-plain flex-1">
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit((form) =>
              form.price === item.price
                ? setError('price', { message: 'Giá mới đang trùng giá hiện tại' })
                : setDraft(form),
            )}
            className="btn btn-primary flex-2"
          >
            Tiếp tục, nhập PIN
          </button>
        </>
      }
    >
      <div className="field-label mb-1">Giá mới mỗi vé</div>
      <Controller
        control={control}
        name="price"
        render={({ field }) => (
          <MoneyInput
            value={field.value}
            onChange={field.onChange}
            label="Giá mới"
            invalid={!!formState.errors.price}
            className="h-14 text-[24px]"
          />
        )}
      />
      <Controller
        control={control}
        name="reason"
        render={({ field }) => (
          <ReasonPicker options={REASONS} value={field.value} onChange={field.onChange} />
        )}
      />
      {error && <p className="mt-2 text-[14px] font-bold text-danger">{error}</p>}
    </Dialog>
  )
}
