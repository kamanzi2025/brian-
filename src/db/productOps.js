import { db } from './db'
import { nowIso } from '../utils/format'

/**
 * "Remove" a product: it is never deleted. It becomes inactive like any other edit
 * (new updated_at, synced = 0), so the removal is uploaded and every device hides it,
 * while past sales, invoices and reports keep the row. Re-activate by saving active: 1.
 * Returns false when the product no longer exists.
 */
export async function removeProduct(id) {
  const current = await db.products.get(id)
  if (!current) return false
  await db.products.put({ ...current, active: 0, updated_at: nowIso(), synced: 0 })
  return true
}
