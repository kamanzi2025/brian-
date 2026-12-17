import { db } from '../db/db'
import { pushableConfigRows } from '../db/fixedConfig'

// Every table that has its own `synced` flag (same list the sync engine pushes).
export const UNSYNCED_TABLES = [
  'products', 'customers', 'suppliers', 'sales', 'expenses', 'payments',
  'purchases', 'quotations', 'returns', 'stock_movements',
  'fixed_expense_config', 'loans',
]

/**
 * Number of local changes still waiting to upload. For fixed_expense_config only
 * the shared row counts, because that is the only row the sync will ever push —
 * a stray row would otherwise show "not yet synced" forever.
 */
export async function countUnsynced() {
  const counts = await Promise.all(
    UNSYNCED_TABLES.map(async (t) => {
      if (t === 'fixed_expense_config') {
        return pushableConfigRows(await db[t].where('synced').equals(0).toArray()).length
      }
      return db[t].where('synced').equals(0).count()
    })
  )
  return counts.reduce((a, b) => a + b, 0)
}
