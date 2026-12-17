import { todayKigali } from './dates'

// MONEY IS SHOWN AS WHOLE FRANCS. Display only: stored values and calculations
// keep whatever precision they have; only the text on screen is rounded.
//   383000 → "383,000"   -641000 → "-641,000"   1234.5 → "1,235"   0.4 → "0"
export const fmt = (n) => {
  const s = Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })
  return s === '-0' ? '0' : s // a tiny negative must not print as "-0"
}

// Same as fmt (kept for the report summary cards that already import it).
export const fmtWhole = fmt

// For invoices and receipts: whole when the amount is whole, otherwise two
// decimals, so a printed line (qty × price = line total) is never off by one.
export const fmtExact = (n) => {
  const r = Math.round(Number(n || 0) * 100) / 100
  return Number.isInteger(r) ? fmt(r) : r.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// Exchange rates are not money amounts: keep two decimals.
export const fmtRate = (n) =>
  Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Business date: today's calendar date in Kigali (see utils/dates.js).
export const today = () => todayKigali()

export const nowIso = () => new Date().toISOString()

export const newId = () => crypto.randomUUID()
