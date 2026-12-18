import { useLayoutEffect, useRef, useState } from 'react'
import { applyMoneyEdit, formatMoneyInput, digitsBefore, caretAfterDigits } from '../utils/moneyInput'

/**
 * Whole-franc money box: shows 15,000 while typing, accepts digits only.
 * `value` may be a number, a numeric string or ''. `onChange` receives a plain
 * number (or '' when the box is empty), never text with commas.
 * An existing value is only displayed (rounded); it is not changed until typed over.
 */
export function MoneyInput({ value, onChange, allowNegative = false, className = '', placeholder = '0', onFocus, onPaste, ...rest }) {
  const ref = useRef(null)
  const caret = useRef(null)
  const dotAt = useRef(null) // digits before a typed "."; later digits are ignored (see applyMoneyEdit)
  const pasted = useRef(false)
  const [minusOnly, setMinusOnly] = useState(false)
  const [, bump] = useState(0)

  const shown = minusOnly ? '-' : formatMoneyInput(value)

  // After React re-renders with the formatted text, put the caret back where it was.
  useLayoutEffect(() => {
    if (caret.current !== null && ref.current && document.activeElement === ref.current) {
      const pos = caretAfterDigits(ref.current.value, caret.current)
      ref.current.setSelectionRange(pos, pos)
    }
    caret.current = null
  })

  function handleChange(e) {
    const text = e.target.value
    const edit = applyMoneyEdit({
      text,
      shown,
      caretDigits: digitsBefore(text, e.target.selectionStart ?? text.length),
      dotAt: dotAt.current,
      pasted: pasted.current,
      allowNegative,
    })
    pasted.current = false
    dotAt.current = edit.dotAt
    if (edit.ignore) {
      // A digit after the dot, or a letter/symbol: drop it and keep the previous value.
      caret.current = edit.dotAt ?? shown.replace(/\D/g, '').length
      bump((n) => n + 1)
      return
    }
    setMinusOnly(allowNegative && text.trim() === '-')
    caret.current = digitsBefore(text, e.target.selectionStart ?? text.length)
    onChange(edit.value)
  }

  return (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode={allowNegative ? 'text' : 'numeric'}
      autoComplete="off"
      className={className}
      placeholder={placeholder}
      value={shown}
      onChange={handleChange}
      onPaste={(e) => { pasted.current = true; onPaste?.(e) }}
      onFocus={(e) => { dotAt.current = null; onFocus?.(e) }}
    />
  )
}
