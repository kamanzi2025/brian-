// Simulates several devices (browsers) sharing one Supabase server.
// There is one Dexie database in the process; "switching device" swaps its
// contents and localStorage, which is what separate browsers would have.
import { store } from './env.mjs' // must be first: installs the in-memory IndexedDB before Dexie loads
import Dexie from 'dexie'
import { db } from '../../src/db/db.js'
import { runSync } from '../../src/sync/syncEngine.js'
import { server, resetServer } from './fakeSupabase.mjs'

export { db, server, resetServer, store }

const saved = {}
let current = null

async function dump() {
  const tables = {}
  for (const t of db.tables) tables[t.name] = await t.toArray()
  return { tables, ls: Object.fromEntries(store) }
}

export async function wipe() {
  for (const t of db.tables) await t.clear()
  store.clear()
}

/** Switch to device `name` (a new one starts empty, like a fresh browser). */
export async function useDevice(name) {
  if (current === name) return
  if (current) saved[current] = await dump()
  await wipe()
  const d = saved[name]
  if (d) {
    for (const [t, rows] of Object.entries(d.tables)) if (rows.length) await db[t].bulkPut(rows)
    for (const [k, v] of Object.entries(d.ls)) store.set(k, v)
  }
  current = name
}

export function forgetDevices() {
  for (const k of Object.keys(saved)) delete saved[k]
  current = null
}

/** Run a sync; returns the error message, or null on success. */
export async function sync() {
  try {
    await runSync()
    return null
  } catch (e) {
    return e.message
  }
}

/**
 * Make the current device look like production TODAY: the old v4 local schema
 * holding `configRows`, then open it with the new code so the v5 upgrade runs.
 */
export async function legacyDevice(configRows, extra = {}) {
  db.close()
  await Dexie.delete('autoparts_manager')
  const { db: old } = await import('./legacyDbV4.mjs')
  await old.open()
  for (const r of configRows) await old.fixed_expense_config.put(r)
  for (const [t, rows] of Object.entries(extra)) await old[t].bulkPut(rows)
  old.close()
  await db.open()
}

// ── record factories ─────────────────────────────────────────────────────────
export const uuid = (n) => `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`

export const sale = (id, date, extra = {}) => ({
  id, date, subtotal: 100000, vat_amount: 0, total: 100000, voided: 0,
  status: 'completed', payment_method: 'cash', updated_at: '2026-11-05T08:00:00Z', synced: 0, ...extra,
})

export const loan = (id, name, monthly_amount, start_date, end_date, extra = {}) => ({
  id, name, monthly_amount, start_date, end_date, lender: null, note: null,
  deleted: false, updated_at: '2026-12-01T00:00:00Z', synced: 1, ...extra,
})

export const expense = (id, date, category, amount) => ({
  id, date, category, amount, description: '', updated_at: '2026-12-03T10:00:00Z', synced: 1,
})

export const CFG_756 = {
  rent: 0, salaries: 0, electricity: 0, water: 0, fuel: 0,
  bank_loan: 756000, other_fixed: 0, start_date: null, end_date: null,
}
