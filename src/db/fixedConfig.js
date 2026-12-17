/**
 * FIXED EXPENSE CONFIG — one shared record for the whole shop.
 *
 * Pure helpers (no Dexie import) so the rules can be tested on their own.
 *
 * There is exactly ONE configuration row, with a fixed id. Every device
 * writes to that same id, so two devices can never end up with two competing
 * rows on the server: the last save wins, like every other synced record.
 */

export const FIXED_CONFIG_ID = '00000000-0000-4000-8000-000000000001'

export const FIXED_AMOUNT_KEYS = [
  'rent', 'salaries', 'electricity', 'water', 'fuel', 'bank_loan', 'other_fixed',
]

const updatedAtOf = (r) => r?.updated_at ?? ''

/**
 * The configuration to use from a list of local rows. Normally one row; if
 * several exist (old data, an import) the shared row wins, otherwise the most
 * recently updated one.
 */
export function pickFixedConfig(rows) {
  if (!rows || rows.length === 0) return undefined
  const shared = rows.find((r) => r.id === FIXED_CONFIG_ID)
  if (shared) return shared
  return [...rows].sort((a, b) => updatedAtOf(b).localeCompare(updatedAtOf(a)))[0]
}

/** True when every amount is zero/blank and no period is set. */
export function isBlankConfig(rec) {
  if (!rec) return true
  const noAmounts = FIXED_AMOUNT_KEYS.every((k) => !(+rec[k] > 0))
  return noAmounts && !rec.start_date && !rec.end_date
}

/**
 * Used when upgrading a device's local database: collapse whatever rows exist
 * (random uuid, or an old numeric auto id) into the single shared row, queued
 * for upload (synced = 0). Returns null when the device has no config, so an
 * empty device never creates — and therefore never uploads — a blank record.
 */
export function collapseLegacyConfig(rows, now) {
  const kept = pickFixedConfig(rows)
  if (!kept) return null
  return { ...kept, id: FIXED_CONFIG_ID, updated_at: kept.updated_at ?? now, synced: 0 }
}

/** Rows the sync may upload for this table: only the shared row. */
export const pushableConfigRows = (rows) => rows.filter((r) => r.id === FIXED_CONFIG_ID)
