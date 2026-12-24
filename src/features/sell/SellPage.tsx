import { useEffect, useState } from 'react'
import { useCatalog } from '../../hooks/useCatalog'
import { getCounter } from '../../services/catalog'
import { isCartLocked, useSellStore } from '../../stores/sell'
import { useTerminalStore } from '../../stores/terminal'
import { OrderPane } from '../payment/OrderPane'
import { applyOrder, moveTo, swap } from './arrange'
import { CategoryRail } from './CategoryRail'
import { TicketCard, type CardArrange } from './TicketCard'
import { animateSwap, useCardDrag } from './useCardDrag'

export function SellPage() {
  const { data, isError, refetch } = useCatalog()
  const counterId = useTerminalStore((state) => state.counterId) ?? ''
  const arrangement = useTerminalStore((state) => state.arrangements[counterId])
  const railOpen = useTerminalStore((state) => state.categoryRailOpen)
  const { items, addProduct, applyPrices } = useSellStore()
  const locked = useSellStore(isCartLocked)
  const paying = useSellStore((state) => !!state.payment)
  const [selected, setSelected] = useState('all')
  const [arranging, setArranging] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)

  // Tính lại giỏ khi bảng giá đổi, và khi hủy thanh toán (đơn chờ trả tiền giữ giá cũ)
  useEffect(() => {
    if (data && !paying) applyPrices(data.products)
  }, [data, paying, applyPrices])

  const categories = applyOrder(data?.categories ?? [], arrangement?.categories)
  const byCategory = categories.flatMap((category) =>
    (data?.products ?? []).filter((product) => product.categoryId === category.id),
  )
  const products = applyOrder(byCategory, arrangement?.products)
  const visible = products.filter((p) => selected === 'all' || p.categoryId === selected)
  const colors = new Map(categories.map((category) => [category.id, category.color]))

  const save = (value: { categories?: string[]; products?: string[] }) =>
    useTerminalStore.getState().arrange(counterId, {
      categories: value.categories ?? arrangement?.categories ?? [],
      products: value.products ?? arrangement?.products ?? [],
    })
  const swapProducts = (a: string, b: string) => {
    animateSwap([a, b], () =>
      save({ products: swap(products.map((product) => product.id), a, b) }),
    )
    setPicked(null)
  }
  const { grid, drag, handlers } = useCardDrag(arranging, swapProducts)
  const arrangeOf = (id: string): CardArrange => {
    if (drag?.id === id) return { state: 'dragging', dx: drag.dx, dy: drag.dy }
    const state = drag?.over === id ? 'over' : !drag && picked === id ? 'picked' : 'idle'
    return { state, dx: 0, dy: 0 }
  }
  const tap = (id: string) => {
    if (!arranging) {
      const product = products.find((item) => item.id === id)
      if (product) addProduct(product)
    } else if (!picked) setPicked(id)
    else if (picked === id) setPicked(null)
    else swapProducts(picked, id)
  }
  const toggleArrange = () => {
    if (!arranging) useTerminalStore.setState({ categoryRailOpen: true })
    setArranging(!arranging)
    setPicked(null)
  }

  return (
    <>
      <CategoryRail
        categories={categories.map((category) => ({
          ...category,
          count: products.filter((product) => product.categoryId === category.id).length,
        }))}
        total={products.length}
        selected={selected}
        onSelect={setSelected}
        open={railOpen}
        onToggle={() => useTerminalStore.setState({ categoryRailOpen: !railOpen })}
        arranging={arranging}
        onArrange={toggleArrange}
        onReset={() => {
          useTerminalStore.getState().arrange(counterId, null)
          setPicked(null)
        }}
        onMove={(id, target) =>
          save({ categories: moveTo(categories.map((category) => category.id), id, target) })
        }
      />
      <section
        ref={grid}
        {...handlers}
        className="no-scrollbar min-w-0 flex-1 overflow-y-auto p-2"
        aria-label="Danh sách vé"
      >
        {isError ? (
          <Empty title="Không tải được danh mục vé" text="Kiểm tra kết nối rồi thử lại.">
            <button type="button" onClick={() => void refetch()} className="btn btn-brand mt-3">
              Tải lại
            </button>
          </Empty>
        ) : !data ? (
          <Empty title="Đang tải danh mục vé" text={getCounter(counterId)?.name ?? ''} />
        ) : products.length === 0 ? (
          <Empty
            title="Quầy chưa được cấu hình loại vé"
            text="Liên hệ trưởng ca để chọn loại vé bán tại quầy này."
          />
        ) : (
          // Thẻ giữ cỡ, chỗ rộng thêm thì thêm vé mỗi hàng (1024px: 3 vé, thu gọn cột loại vé: 4 vé)
          <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
            {visible.map((product) => (
              <TicketCard
                key={product.id}
                product={product}
                color={colors.get(product.categoryId) ?? 'var(--color-brand)'}
                qty={items.find((item) => item.productId === product.id)?.qty ?? 0}
                disabled={!arranging && locked}
                arrange={arranging ? arrangeOf(product.id) : undefined}
                onTap={() => tap(product.id)}
              />
            ))}
          </div>
        )}
      </section>
      <OrderPane />
    </>
  )
}

function Empty({
  title,
  text,
  children,
}: {
  title: string
  text: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center">
      <b className="text-[19px]">{title}</b>
      <p className="mt-1 text-[14px] text-muted">{text}</p>
      {children}
    </div>
  )
}
