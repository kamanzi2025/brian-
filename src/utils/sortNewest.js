// Newest first for list screens: date desc, then created_at desc (falls back to
// updated_at, which is set on creation), then id desc as a stable last key.
// `dateField` is the record's own date column (all list tables use 'date').
export function compareNewestFirst(a, b, dateField = 'date') {
  const d = String(b[dateField] ?? '').localeCompare(String(a[dateField] ?? ''))
  if (d !== 0) return d
  const ta = a.created_at ?? a.updated_at ?? ''
  const tb = b.created_at ?? b.updated_at ?? ''
  const t = String(tb).localeCompare(String(ta))
  if (t !== 0) return t
  return String(b.id ?? '').localeCompare(String(a.id ?? ''))
}

export const sortNewestFirst = (rows, dateField = 'date') =>
  [...rows].sort((a, b) => compareNewestFirst(a, b, dateField))

export const sortSalesNewestFirst = (rows) => sortNewestFirst(rows, 'date')
export const sortPurchasesNewestFirst = (rows) => sortNewestFirst(rows, 'date')
export const sortReturnsNewestFirst = (rows) => sortNewestFirst(rows, 'date')
export const sortPaymentsNewestFirst = (rows) => sortNewestFirst(rows, 'date')
export const sortExpensesNewestFirst = (rows) => sortNewestFirst(rows, 'date')
