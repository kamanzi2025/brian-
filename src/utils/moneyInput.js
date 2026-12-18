// Helpers for whole-franc (RWF) money inputs. Pure functions, no React.

/**
 * Turn whatever was typed or pasted into a whole number.
 *   "15000" / "15,000" → 15000      "1.5" / "1,5" → 1 (decimal part dropped)
 *   "007" → 7     "" → ''     "abc" → ''     "-500" → -500 only when allowNegative
 * Commas are thousands separators and are ignored. A "." starts a decimal part,
 * which is dropped (whole francs only).
 * Returns a number, or '' when there is nothing to show.
 */
export function parseMoney(raw, { allowNegative = false } = {}) {
  const text = String(raw ?? '')
  const negative = allowNegative && text.trim().startsWith('-')
  const whole = text.split('.')[0]
  const digits = whole.replace(/\D/g, '')
  if (digits === '') return ''
  const n = Number(digits)
  if (!Number.isFinite(n)) return ''
  return negative && n !== 0 ? -n : n
}

/** Text shown in the box: thousands commas, whole francs, '' when empty. */
export function formatMoneyInput(value) {
  if (value === '' || value == null) return ''
  const n = Number(value)
  if (!Number.isFinite(n)) return ''
  const s = Math.round(n).toLocaleString('en-US', { maximumFractionDigits: 0 })
  return s === '-0' ? '0' : s
}

/** How many digits sit before position `pos` in `text` (used to keep the caret steady). */
export const digitsBefore = (text, pos) => text.slice(0, pos).replace(/\D/g, '').length

/** Caret position in `formatted` that has `count` digits before it. */
export function caretAfterDigits(formatted, count) {
  if (count <= 0) return formatted.startsWith('-') ? 1 : 0
  let seen = 0
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) seen++
    if (seen === count) return i + 1
  }
  return formatted.length
}

/** Yuan x rate → whole francs (rounded when filled, so the box shows exactly what is saved). */
export const rmbToRwf = (rmb, rate) => Math.round(Number(rmb) * Number(rate))
