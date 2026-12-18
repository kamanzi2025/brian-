// Newest first: date desc, then created time desc (falls back to updated_at,
// which is set when a sale is created), then id desc as a stable last key.
export function compareSalesNewestFirst(a, b) {
  const d = String(b.date ?? '').localeCompare(String(a.date ?? ''))
  if (d !== 0) return d
  const ta = a.created_at ?? a.updated_at ?? ''
  const tb = b.created_at ?? b.updated_at ?? ''
  const t = String(tb).localeCompare(String(ta))
  if (t !== 0) return t
  return String(b.id ?? '').localeCompare(String(a.id ?? ''))
}

export function sortSalesNewestFirst(rows) {
  return [...rows].sort(compareSalesNewestFirst)
}
