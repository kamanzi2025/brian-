// End-to-end report numbers through the real Dexie queries (in-memory database).
// The clock is frozen at 2026-12-17 so results never depend on the real date.
import { describe, it, before, after, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { db, wipe, sale, loan, expense, uuid, CFG_756 } from './helpers/device.mjs'
import { computePL, computePLMonthly } from '../src/reports/compute.js'
import { getPresetRange } from '../src/reports/dateHelpers.js'
import { FIXED_CONFIG_ID } from '../src/db/fixedConfig.js'

const config = (over = {}) => ({ id: FIXED_CONFIG_ID, ...CFG_756, updated_at: '2026-12-01T00:00:00Z', synced: 1, ...over })

before(async () => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-17T10:00:00Z') })
  await db.open()
})
after(() => mock.timers.reset())
beforeEach(wipe)

describe('Fixed Bank Loan of 756,000 per month', () => {
  beforeEach(async () => {
    await db.sales.put(sale(uuid(1), '2026-11-05'))
    await db.fixed_expense_config.put(config())
  })
  it('shows 756,000 for This Month (1–31 Dec 2026)', async () => {
    const r = getPresetRange('this_month')
    assert.deepEqual(r, { from: '2026-12-01', to: '2026-12-31' })
    assert.equal((await computePL(r)).fixedExpenses, 756000)
  })
  it('shows 756,000 for Last Month (1–30 Nov 2026), never 1,512,000', async () => {
    const r = getPresetRange('last_month')
    assert.deepEqual(r, { from: '2026-11-01', to: '2026-11-30' })
    assert.equal((await computePL(r)).fixedExpenses, 756000)
  })
  it('a logged Bank Loan payment in December replaces the fixed amount (still 756,000)', async () => {
    await db.expenses.put(expense(uuid(2), '2026-12-03', 'Bank Loan', 756000))
    assert.equal((await computePL(getPresetRange('this_month'))).expenses, 756000)
  })
})

describe('two loans with different amounts and end dates', () => {
  beforeEach(async () => {
    await db.sales.put(sale(uuid(1), '2026-09-20'))
    await db.loans.bulkPut([
      loan(uuid(10), 'Loan A', 100000, '2026-10-01', '2026-11-30'),
      loan(uuid(11), 'Loan B', 250000, '2026-11-01', '2027-02-28'),
    ])
  })
  it('appear only in the right months', async () => {
    const rows = await computePLMonthly({ from: '2026-09-01', to: '2026-12-31' })
    const byMonth = Object.fromEntries(rows.map((m) => [m.key, m.fixedExpenses]))
    assert.equal(byMonth['2026-09'] ?? 0, 0)
    assert.equal(byMonth['2026-10'], 100000)
    assert.equal(byMonth['2026-11'], 350000)
    assert.equal(byMonth['2026-12'], 250000)
    assert.ok(!('2027-01' in byMonth))
  })
  it('All Time = 700,000 and lists each loan by name', async () => {
    const r = await computePL(getPresetRange('all_time'))
    assert.equal(r.fixedExpenses, 700000)
    assert.equal(r.expenseByCategory['Loan: Loan A'], 200000)
    assert.equal(r.expenseByCategory['Loan: Loan B'], 500000)
  })
  it('a soft-deleted loan stops being charged', async () => {
    await db.loans.update(uuid(11), { deleted: true })
    assert.equal((await computePL(getPresetRange('all_time'))).fixedExpenses, 200000)
  })
})

describe('Loan + fixed Bank Loan + one-off Bank Loan are counted once', () => {
  it('Oct uses the fixed amount, Nov and Dec use the loan only', async () => {
    await db.sales.put(sale(uuid(1), '2026-10-05'))
    await db.fixed_expense_config.put(config())
    await db.loans.put(loan(uuid(10), 'Equity loan', 756000, '2026-11-01', null))
    await db.expenses.put(expense(uuid(2), '2026-12-03', 'Bank Loan', 756000))
    const rows = await computePLMonthly({ from: '2026-10-01', to: '2026-12-31' })
    assert.deepEqual(Object.fromEntries(rows.map((m) => [m.key, m.expenses])),
      { '2026-10': 756000, '2026-11': 756000, '2026-12': 756000 })
  })
})

describe('All Time is realistic', () => {
  it('starts at the first real data (Oct 2026), not year 2000', async () => {
    await db.sales.put(sale(uuid(1), '2026-10-15'))
    await db.fixed_expense_config.put(config({ rent: 500000, salaries: 300000, bank_loan: 0 }))
    assert.equal((await computePL(getPresetRange('all_time'))).fixedExpenses, 3 * 800000)
    assert.equal((await computePL(getPresetRange('this_year'))).fixedExpenses, 3 * 800000)
  })
})

describe('sales numbers are not touched by recurring costs', () => {
  it('revenue stays the sale subtotal', async () => {
    await db.sales.put(sale(uuid(1), '2026-12-05', { subtotal: 100000, vat_amount: 18000, total: 118000 }))
    await db.loans.put(loan(uuid(10), 'L', 5, '2026-12-01', null))
    const r = await computePL(getPresetRange('this_month'))
    assert.equal(r.revenue, 100000)
    assert.equal(r.vatCollected, 18000)
  })
})
