// Helpers for telling products apart by more than their name.
// The part number lives in `sku` (the form has always labelled it "Part No.").

export const NO_PART_NUMBER = 'No part number'

export function partNumber(p) {
  return p?.sku?.trim() || ''
}

// "Toyota, Honda · Corolla · 2010–2020" built from the fitment fields.
export function fitment(p) {
  if (!p) return ''
  const years =
    p.year_from && p.year_to ? `${p.year_from}–${p.year_to}`
    : p.year_from ? `${p.year_from}+`
    : p.year_to ? `up to ${p.year_to}`
    : ''
  return [p.vehicle_makes, p.vehicle_models, years]
    .map((s) => (s == null ? '' : String(s).trim()))
    .filter(Boolean)
    .join(' · ')
}

export function description(p) {
  return p?.description?.trim() || ''
}

// Single-line label for plain-text receipts (WhatsApp / email).
export function productTextLabel(p, fallbackName = 'Unknown product') {
  const name = p?.name ?? fallbackName
  const pn = partNumber(p)
  return pn ? `${name} [${pn}]` : name
}

// Fields the product pickers search on.
export const PRODUCT_SEARCH_KEYS = ['name', 'sku', 'oem_number', 'description']

/**
 * Is this product on sale? The flag is 1/0 on this device but true/false once a row
 * has come back from the server (Postgres boolean), so BOTH forms count. Only an
 * explicit 0 or false means inactive; old rows without the field are active.
 */
export const isProductActive = (p) => p?.active !== 0 && p?.active !== false

/** Only the products that may be sold or bought (pickers, search). Keeps order. */
export const activeProducts = (list) => (list ?? []).filter(isProductActive)
