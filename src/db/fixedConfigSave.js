import { db } from './db'
import { nowIso } from '../utils/format'
import { lastDayOfMonth } from '../utils/dates'
import { FIXED_CONFIG_ID, pickFixedConfig, isBlankConfig } from './fixedConfig'

/**
 * Save the Fixed Monthly Expenses form. `loaded` must be true only once the
 * saved configuration has been read AND put into the form; before that the
 * form is just empty defaults and must never overwrite saved data.
 * Returns true when a row was written.
 */
export async function saveFixedConfig(form, loaded) {
  if (!loaded) return false
  const existing = pickFixedConfig(await db.fixed_expense_config.toArray())
  const record = {
    id:          FIXED_CONFIG_ID,
    rent:        parseFloat(form.rent) || 0,
    salaries:    parseFloat(form.salaries) || 0,
    electricity: parseFloat(form.electricity) || 0,
    water:       parseFloat(form.water) || 0,
    fuel:        parseFloat(form.fuel) || 0,
    bank_loan:   parseFloat(form.bank_loan) || 0,
    other_fixed: parseFloat(form.other_fixed) || 0,
    start_date:  form.start_month ? `${form.start_month}-01` : null,
    end_date:    form.end_month ? lastDayOfMonth(form.end_month) : null,
    updated_at:  nowIso(),
    synced:      0,
  }
  // A blank form on a device with no configuration must not create (and upload) an empty record.
  if (!existing && isBlankConfig(record)) return false
  await db.fixed_expense_config.where('id').notEqual(FIXED_CONFIG_ID).delete()
  await db.fixed_expense_config.put(record)
  return true
}
