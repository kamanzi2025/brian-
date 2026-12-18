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

/** The text that was inserted when `before` became `after` (common start and end removed). */
export function insertedText(before, after) {
  let start = 0
  const max = Math.min(before.length, after.length)
  while (start < max && before[start] === after[start]) start++
  let end = 0
  while (end < max - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++
  return after.slice(start, after.length - end)
}

/**
 * One edit of a money box, as a pure function (the component feeds it every change event).
 *
 * The box never shows a typed "." (whole francs only), so without extra state the
 * digit typed after the dot looked like an ordinary digit and made the amount ten
 * times too large (13500 . 5 → 135,005). `dotAt` remembers "the user typed a dot after
 * this many digits"; while it is set, digits typed at or after that position are
 * ignored. It is cleared by pasting, deleting, or (in the component) focus.
 *
 * @param text        the box's text after the edit (what the browser reports)
 * @param shown       the text the box showed before the edit
 * @param caretDigits digits before the caret in `text`
 * @param dotAt       digits before the typed dot, or null when not in a decimal part
 * @param pasted      true when the edit came from a paste
 * @returns { value, dotAt, ignore }  ignore = leave the amount untouched
 */
export function applyMoneyEdit({ text, shown, caretDigits, dotAt = null, pasted = false, allowNegative = false }) {
  const parse = (t) => parseMoney(t, { allowNegative })
  const countDigits = (t) => t.replace(/\D/g, '').length
  // Characters this edit INSERTED (what is new compared with what the box showed).
  // Only letters/symbols that no money box accepts are rejected: the box keeps its value.
  // Deleting (backspace, cut) inserts nothing, so it is never rejected.
  const inserted = insertedText(shown, text)
  const accepted = allowNegative ? /[\d.,-]/ : /[\d.,]/
  if (inserted !== '' && !accepted.test(inserted)) {
    return { value: parse(shown), dotAt, ignore: true }
  }
  // Pasted (or any multi-character change): parse it whole; everything after a "." is dropped.
  if (pasted || Math.abs(text.length - shown.length) > 1) {
    return { value: parse(text), dotAt: null, ignore: false }
  }
  // A "." was typed: remember where, and cut everything after it.
  const dot = text.indexOf('.')
  if (dot !== -1) {
    return { value: parse(text), dotAt: digitsBefore(text, dot), ignore: false }
  }
  const delta = countDigits(text) - countDigits(shown)
  if (dotAt !== null) {
    if (delta > 0) {
      const insertedAt = caretDigits - delta
      if (insertedAt >= dotAt) return { value: parse(shown), dotAt, ignore: true } // digit after the dot: dropped
      return { value: parse(text), dotAt: dotAt + delta, ignore: false } // typed before the dot: fine
    }
    return { value: parse(text), dotAt: null, ignore: false } // deleting leaves the decimal part
  }
  return { value: parse(text), dotAt: null, ignore: false }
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
