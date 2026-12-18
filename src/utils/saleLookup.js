// New Return "Find": the invoice number is the first 8 characters of the sale id,
// shown in capitals. Accept upper or lower case, ignore spaces around it.
export const normalizeSaleLookup = (text) => String(text ?? '').trim().toLowerCase()

export function findSaleByLookup(sales, text) {
  const q = normalizeSaleLookup(text)
  if (!q) return null
  return sales.find((s) => String(s.id).toLowerCase() === q)
    ?? sales.find((s) => String(s.id).toLowerCase().startsWith(q))
    ?? null
}
