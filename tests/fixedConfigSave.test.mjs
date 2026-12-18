// Fixed Expenses: saving before the saved configuration has loaded must not write.
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { db, wipe } from './helpers/device.mjs'
import { saveFixedConfig } from '../src/db/fixedConfigSave.js'
import { FIXED_CONFIG_ID } from '../src/db/fixedConfig.js'

const EMPTY = { rent: '', salaries: '', electricity: '', water: '', fuel: '', bank_loan: '', other_fixed: '', start_month: '', end_month: '' }

describe('Fixed Expenses save', () => {
  beforeEach(async () => {
    await wipe()
    await db.fixed_expense_config.put({ id: FIXED_CONFIG_ID, rent: 100000, salaries: 0, electricity: 0, water: 0, fuel: 0, bank_loan: 0, other_fixed: 0, start_date: '2026-01-01', end_date: null, updated_at: '2026-12-01T00:00:00Z', synced: 1 })
  })
  it('save before load: nothing is written, saved Rent stays 100000', async () => {
    assert.equal(await saveFixedConfig(EMPTY, false), false)
    const row = await db.fixed_expense_config.get(FIXED_CONFIG_ID)
    assert.equal(row.rent, 100000)
    assert.equal(row.synced, 1)
    assert.equal(row.updated_at, '2026-12-01T00:00:00Z')
  })
  it('save after load writes the form values', async () => {
    assert.equal(await saveFixedConfig({ ...EMPTY, rent: '120000', start_month: '2026-01' }, true), true)
    const row = await db.fixed_expense_config.get(FIXED_CONFIG_ID)
    assert.equal(row.rent, 120000)
    assert.equal(row.synced, 0)
  })
  it('a blank form on a device with no configuration still writes nothing', async () => {
    await wipe()
    assert.equal(await saveFixedConfig(EMPTY, true), false)
    assert.equal(await db.fixed_expense_config.count(), 0)
  })
})
