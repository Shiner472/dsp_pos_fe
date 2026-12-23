import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { formatNumber, parseMoney } from '../lib/money'
import { telex } from '../lib/telex'
import { useTerminalStore } from '../stores/terminal'
import { Icon } from './Icon'

const isField = (target: EventTarget | null): target is HTMLInputElement =>
  target instanceof HTMLInputElement && !!target.dataset.kb

function setValue(input: HTMLInputElement, value: string) {
  // Ghi qua setter gốc để React nhận được sự kiện onChange
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

const TEXT_ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']
const SYMBOL_ROWS = ['1234567890', '@#&/-_():;', ",.'!?+%*=", '<>[]{}~']

/** Bàn phím ảo dùng chung, tự hiện khi chạm vào ô có data-kb */
export function VirtualKeyboard() {
  const enabled = useTerminalStore((state) => state.touchKeyboard)
  const [input, setInput] = useState<HTMLInputElement | null>(null)

  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => isField(event.target) && setInput(event.target)
    const hide = () => setTimeout(() => !isField(document.activeElement) && setInput(null), 50)
    let pressing = false
    const onPointerDown = () => (pressing = true)
    const onPointerEnd = () => {
      pressing = false
      hide()
    }
    // Đang chạm vào nút: chờ chạm xong mới ẩn, nếu không bố cục xê dịch và nút bị trượt
    const onFocusOut = () => !pressing && hide()
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('pointerup', onPointerEnd, true)
    document.addEventListener('pointercancel', onPointerEnd, true)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('pointerup', onPointerEnd, true)
      document.removeEventListener('pointercancel', onPointerEnd, true)
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  if (!enabled || !input) return null
  return <Keyboard key={input.getAttribute('aria-label')} input={input} />
}

function Keyboard({ input }: { input: HTMLInputElement }) {
  const panel = useRef<HTMLDivElement>(null)
  const telexDefault = useTerminalStore((state) => state.telex)
  const mode = input.dataset.kb
  const [text, setText] = useState(input.value)
  const [vietnamese, setVietnamese] = useState(telexDefault)
  const [upper, setUpper] = useState(false)
  const [symbols, setSymbols] = useState(false)
  /** Ô tiền đang có sẵn số: phím đầu tiên thay số cũ thay vì nối vào */
  const [fresh, setFresh] = useState(mode === 'money')
  const isPad = mode === 'money' || mode === 'num'
  const inOrder = !!input.closest('[data-kb-zone="order"]')
  /** Ô tiền lúc thanh toán: bàn phím số trải ngang đáy màn hình */
  const wide = mode === 'money' && !!input.closest('[data-kb-zone="payment"]')
  /** Ô khác trong vùng đơn hàng: bàn phím nằm bên trái để không che đơn */
  const beside = inOrder && !wide

  useEffect(() => {
    const sync = () => setText(input.value)
    // React định dạng lại giá trị sau sự kiện input
    const later = () => requestAnimationFrame(sync)
    input.addEventListener('input', later)
    return () => input.removeEventListener('input', later)
  }, [input])

  useLayoutEffect(() => {
    if (beside) return
    const root = document.documentElement
    root.style.setProperty('--kb-h', `${panel.current?.offsetHeight ?? 0}px`)
    const frame = requestAnimationFrame(() => input.scrollIntoView({ block: 'center' }))
    return () => {
      cancelAnimationFrame(frame)
      root.style.removeProperty('--kb-h')
    }
  }, [beside, input])

  const type = (char: string) => {
    if (mode === 'money') {
      const next = parseMoney((fresh ? '' : input.value) + char)
      setFresh(false)
      setValue(input, next ? formatNumber(next) : '')
      return
    }
    if (input.maxLength > 0 && input.value.length >= input.maxLength) return
    const key = upper ? char.toUpperCase() : char
    const useTelex = mode === 'text' && vietnamese && /^[a-z]$/i.test(char)
    setValue(input, useTelex ? telex(input.value, key) : input.value + key)
    setUpper(false)
  }
  const erase = () => {
    setFresh(false)
    if (mode === 'money') {
      const next = Math.floor(parseMoney(input.value) / 10)
      setValue(input, next ? formatNumber(next) : '')
    } else setValue(input, [...input.value].slice(0, -1).join(''))
  }
  const clear = () => {
    setFresh(false)
    setValue(input, '')
  }

  const key = 'flex h-14 min-w-0 flex-1 items-center justify-center rounded-xl bg-white text-[20px] font-bold text-ink shadow-sm active:bg-emerald-100'
  const special = `${key} bg-slate-200 text-[15px]`
  const rows = symbols ? SYMBOL_ROWS : TEXT_ROWS

  if (wide)
    return (
      <div
        ref={panel}
        role="group"
        aria-label="Bàn phím ảo"
        onPointerDown={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        className="fixed inset-x-0 bottom-0 z-60 border-t-2 border-line bg-slate-300 px-2.5 py-2 shadow-[0_-12px_30px_rgba(5,58,31,.18)]"
      >
        <div className="mx-auto mb-2 flex max-w-[820px] items-center gap-2 rounded-2xl border-2 border-brand bg-white py-1 pr-1.5 pl-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-bold text-muted uppercase">
              {input.getAttribute('aria-label')?.replace(/ (dòng \d+)$/i, ' · $1')}
            </div>
            <div className={`truncate text-[20px] leading-6 font-extrabold ${fresh ? 'text-muted' : ''}`}>
              {text ? `${text} đ` : <span className="font-normal text-slate-400">0 đ</span>}
            </div>
          </div>
          <button type="button" onClick={clear} className="btn btn-plain">
            <Icon name="close" className="size-4" />
            Xóa số
          </button>
          <button type="button" onClick={() => input.blur()} className="btn btn-brand px-5">
            Xong
          </button>
          <button
            type="button"
            onClick={() => input.blur()}
            aria-label="Thu bàn phím"
            className="btn btn-plain w-11 px-0"
          >
            <Icon name="chevronDown" className="size-5" />
          </button>
        </div>
        <div className="mx-auto grid max-w-[420px] grid-cols-3 gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => type(digit)}
              className={`${key} h-11! ${digit === '000' ? 'bg-slate-100! text-[16px]!' : ''}`}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={erase}
            aria-label="Xóa một ký tự"
            className={`${key} h-11! bg-slate-100!`}
          >
            <Icon name="backspace" className="size-6" />
          </button>
        </div>
      </div>
    )

  return (
    <div
      ref={panel}
      role="group"
      aria-label="Bàn phím ảo"
      // Giữ con trỏ ở ô nhập khi bấm phím
      onPointerDown={(event) => event.preventDefault()}
      onMouseDown={(event) => event.preventDefault()}
      className={`fixed bottom-0 left-0 z-60 border-t-2 border-line bg-brand-soft p-2.5 shadow-[0_-12px_30px_rgba(5,58,31,.18)] ${
        beside ? 'right-[480px]' : 'right-0'
      }`}
    >
      <div className={isPad ? 'mx-auto max-w-[460px]' : 'mx-auto max-w-[980px]'}>
        <div className="mb-2 flex items-center gap-2">
          <div className="min-w-0 flex-1 rounded-xl bg-white px-3 py-1">
            <div className="truncate text-[11px] font-bold text-muted">
              {input.getAttribute('aria-label')}
            </div>
            <div className={`truncate text-[18px] leading-6 font-bold ${fresh ? 'text-muted' : ''}`}>
              {text || <span className="font-normal text-slate-400">{input.placeholder}</span>}
            </div>
          </div>
          <button type="button" onClick={clear} className="btn btn-plain bg-white">
            Xóa
          </button>
          <button type="button" onClick={() => input.blur()} className="btn btn-brand">
            Xong
          </button>
        </div>
        {isPad ? (
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button key={digit} type="button" onClick={() => type(digit)} className={key}>
                {digit}
              </button>
            ))}
            {mode === 'money' ? (
              <button type="button" onClick={() => type('000')} className={special}>
                000
              </button>
            ) : (
              <span />
            )}
            <button type="button" onClick={() => type('0')} className={key}>
              0
            </button>
            <button type="button" onClick={erase} aria-label="Xóa một ký tự" className={special}>
              <Icon name="backspace" className="size-6" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {rows.map((row, index) => (
              <div key={row} className="flex gap-1.5">
                {index === 3 && !symbols && (
                  <button
                    type="button"
                    onClick={() => setUpper(!upper)}
                    aria-label="Chữ hoa"
                    aria-pressed={upper}
                    className={`${special} ${upper ? 'bg-brand text-white' : ''}`}
                  >
                    <Icon name="shift" />
                  </button>
                )}
                {[...row].map((char) => (
                  <button key={char} type="button" onClick={() => type(char)} className={key}>
                    {upper ? char.toUpperCase() : char}
                  </button>
                ))}
                {index === 3 && (
                  <button type="button" onClick={erase} aria-label="Xóa một ký tự" className={special}>
                    <Icon name="backspace" className="size-6" />
                  </button>
                )}
              </div>
            ))}
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setSymbols(!symbols)} className={special}>
                {symbols ? 'ABC' : '?123'}
              </button>
              {mode === 'text' && (
                <button
                  type="button"
                  aria-pressed={vietnamese}
                  onClick={() => setVietnamese(!vietnamese)}
                  className={`${special} ${vietnamese ? 'bg-brand text-white' : ''}`}
                >
                  {vietnamese ? 'Telex' : 'EN'}
                </button>
              )}
              <button type="button" onClick={() => type(' ')} className={`${special} flex-[5]`}>
                dấu cách
              </button>
              <button type="button" onClick={() => type('-')} className={key}>
                -
              </button>
              <button type="button" onClick={() => type('.')} className={key}>
                .
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
