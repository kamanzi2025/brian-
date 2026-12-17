// Fixed monthly expenses, loans, and the shared-config rules (pure logic, no database).
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { fixedExpensesForRange, monthKeys } from '../src/reports/fixedExpenses.js'
import { loansForRange, loanActiveMonths, withoutLoanDuplicates, findLoanLikeItems } from '../src/reports/loans.js'
import {
  FIXED_CONFIG_ID, pickFixedConfig, isBlankConfig, collapseLegacyConfig, pushableConfigRows,
} from '../src/db/fixedConfig.js'

const TODAY = '2026-12-17'
const cfg = (over = {}) => ({
  rent: 0, salaries: 0, electricity: 0, water: 0, fuel: 0, bank_loan: 0, other_fixed: 0,
  start_date: null, end_date: null, ...over,
})
const fixed = (o) => fixedExpensesForRange({ today: TODAY, dataStart: '2026-10-01', expenses: [], ...o })
const loan = (name, monthly_amount, start_date, end_date = null, extra = {}) =>
  ({ id: name, name, monthly_amount, start_date, end_date, deleted: false, ...extra })

describe('fixed expenses: once per calendar month', () => {
  it('monthKeys lists every month inclusive', () => {
    assert.deepEqual(monthKeys('2026-10-31', '2026-12-01'), ['2026-10', '2026-11', '2026-12'])
  })
  it('a 756,000 Bank Loan is 756,000 in This Month and in Last Month, never 1,512,000', () => {
    const config = cfg({ bank_loan: 756000 })
    assert.equal(fixed({ config, from: '2026-12-01', to: '2026-12-31' }).total, 756000)
    assert.equal(fixed({ config, from: '2026-11-01', to: '2026-11-30' }).total, 756000)
  })
  it('the old shifted range 10-31 → 11-30 touches two months (the bug this guards against)', () => {
    assert.equal(fixed({ config: cfg({ bank_loan: 756000 }), from: '2026-10-31', to: '2026-11-30' }).total, 1512000)
  })
  it('charges nothing before the start month and nothing after the end month', () => {
    const config = cfg({ rent: 100, start_date: '2026-11-01', end_date: '2026-11-30' })
    assert.equal(fixed({ config, from: '2026-10-01', to: '2026-10-31' }).total, 0)
    assert.equal(fixed({ config, from: '2026-11-01', to: '2026-11-30' }).total, 100)
    assert.equal(fixed({ config, from: '2026-12-01', to: '2026-12-31' }).total, 0)
  })
  it('never charges future months', () => {
    assert.equal(fixed({ config: cfg({ rent: 100 }), from: '2027-01-01', to: '2027-01-31' }).total, 0)
  })
  it('All Time runs from the first real data to today (3 months), not from year 2000', () => {
    const r = fixed({ config: cfg({ rent: 500000, salaries: 300000 }), from: '2000-01-01', to: TODAY })
    assert.equal(r.total, 3 * 800000)
    assert.deepEqual(Object.keys(r.byMonth), ['2026-10', '2026-11', '2026-12'])
  })
  it('a logged one-off expense in the same category replaces the fixed amount that month', () => {
    const r = fixed({
      config: cfg({ bank_loan: 756000 }), from: '2026-12-01', to: '2026-12-31',
      expenses: [{ date: '2026-12-03', category: 'Bank Loan', amount: 756000 }],
    })
    assert.equal(r.total, 0) // the logged expense itself is counted with the other expenses
  })
  it('nothing without a config or without any real data', () => {
    assert.equal(fixed({ config: undefined, from: '2026-12-01', to: '2026-12-31' }).total, 0)
    assert.equal(fixed({ config: cfg({ rent: 5 }), dataStart: null, from: '2026-12-01', to: '2026-12-31' }).total, 0)
  })
})

describe('loans: once per calendar month, start month to end month', () => {
  const A = loan('Loan A', 100000, '2026-10-01', '2026-11-30')
  const B = loan('Loan B', 250000, '2026-11-01', '2027-02-28')
  const range = (from, to, loans = [A, B]) => loansForRange({ loans, from, to, today: TODAY })

  it('two loans with different amounts and end dates appear only in their own months', () => {
    assert.equal(range('2026-09-01', '2026-09-30').total, 0)
    assert.equal(range('2026-10-01', '2026-10-31').total, 100000)
    assert.equal(range('2026-11-01', '2026-11-30').total, 350000)
    assert.equal(range('2026-12-01', '2026-12-31').total, 250000) // A has ended
  })
  it('does not charge future months, even though B runs to February', () => {
    assert.equal(range('2027-01-01', '2027-02-28').total, 0)
    assert.equal(range('2026-10-01', '2027-02-28').total, 100000 + 350000 + 250000)
  })
  it('reports each loan under its own name', () => {
    const r = range('2026-01-01', '2026-12-31')
    assert.equal(r.byCategory['Loan: Loan A'], 200000)
    assert.equal(r.byCategory['Loan: Loan B'], 500000)
  })
  it('a loan with no end month keeps running up to this month', () => {
    assert.equal(range('2026-01-01', '2026-12-31', [loan('Open', 10, '2026-10-15')]).total, 30)
  })
  it('a one-month loan is charged once', () => {
    assert.equal(range('2026-01-01', '2026-12-31', [loan('Once', 70, '2026-11-01', '2026-11-30')]).total, 70)
  })
  it('a loan starting in the future costs nothing yet', () => {
    assert.equal(range('2026-01-01', '2026-12-31', [loan('Later', 70, '2027-03-01')]).total, 0)
  })
  it('soft-deleted loans and zero amounts are ignored', () => {
    assert.equal(range('2026-01-01', '2026-12-31', [loan('Gone', 70, '2026-10-01', null, { deleted: true })]).total, 0)
    assert.equal(range('2026-01-01', '2026-12-31', [loan('Zero', 0, '2026-10-01')]).total, 0)
  })
  it('a range touching two months charges both (same rule as fixed expenses)', () => {
    assert.equal(range('2026-10-31', '2026-11-30', [A]).total, 200000)
  })
})

describe('no double counting between Fixed Expenses and Loans', () => {
  const loans = [loan('Equity', 756000, '2026-11-01')]
  const months = loanActiveMonths(loans, TODAY)

  it('lists the months a loan applies to', () => {
    assert.deepEqual([...months].sort(), ['2026-11', '2026-12'])
  })
  it('the fixed Bank Loan is skipped in loan months but still used before them', () => {
    const config = cfg({ bank_loan: 756000 })
    const r = fixed({ config, from: '2026-10-01', to: '2026-12-31', loanMonths: months })
    assert.deepEqual(r.byMonth, { '2026-10': 756000 })
  })
  it('only the Bank Loan field is skipped, other fixed costs still count', () => {
    const r = fixed({ config: cfg({ bank_loan: 756000, rent: 100 }), from: '2026-11-01', to: '2026-11-30', loanMonths: months })
    assert.equal(r.total, 100)
  })
  it('one-off "Bank Loan" expenses in loan months are dropped, others kept', () => {
    const kept = withoutLoanDuplicates([
      { date: '2026-12-03', category: 'Bank Loan', amount: 756000 },
      { date: '2026-10-03', category: 'Bank Loan', amount: 1 },
      { date: '2026-12-04', category: 'Rent', amount: 2 },
    ], months)
    assert.deepEqual(kept.map((e) => e.amount), [1, 2])
  })
  it('does nothing when there are no loans', () => {
    const list = [{ date: '2026-12-03', category: 'Bank Loan', amount: 5 }]
    assert.equal(withoutLoanDuplicates(list, new Set()), list)
  })
  it('the read-only finder lists loan-like fixed amounts and expenses', () => {
    const found = findLoanLikeItems({
      config: cfg({ bank_loan: 756000 }),
      expenses: [
        { date: '2026-12-03', category: 'Bank Loan', amount: 756000, description: '' },
        { date: '2026-12-05', category: 'Other', amount: 9, description: 'repay loan instalment' },
        { date: '2026-12-06', category: 'Rent', amount: 1, description: 'office' },
      ],
    })
    assert.deepEqual(found.map((f) => f.kind), ['fixed', 'expense', 'expense'])
  })
})

describe('the shared fixed-expense record', () => {
  const row = (id, rent, updated_at) => ({ id, rent, updated_at })
  it('prefers the shared row, otherwise the newest', () => {
    assert.equal(pickFixedConfig([row('x', 1, '2026-12-09'), row(FIXED_CONFIG_ID, 2, '2026-01-01')]).rent, 2)
    assert.equal(pickFixedConfig([row('a', 1, '2026-01-01'), row('b', 2, '2026-06-01')]).rent, 2)
    assert.equal(pickFixedConfig([]), undefined)
  })
  it('an old local row becomes the shared row, queued for upload', () => {
    const k = collapseLegacyConfig([{ id: 7, rent: 400000, updated_at: '2026-11-20', synced: 1 }], 'now')
    assert.equal(k.id, FIXED_CONFIG_ID)
    assert.equal(k.rent, 400000)
    assert.equal(k.synced, 0)
  })
  it('a device with no config stays empty — nothing to upload', () => {
    assert.equal(collapseLegacyConfig([], 'now'), null)
  })
  it('a blank record is recognised, so it can be refused', () => {
    assert.ok(isBlankConfig(undefined))
    assert.ok(isBlankConfig(cfg()))
    assert.ok(!isBlankConfig(cfg({ fuel: 1 })))
    assert.ok(!isBlankConfig(cfg({ start_date: '2026-01-01' })))
  })
  it('only the shared row may be pushed', () => {
    assert.deepEqual(pushableConfigRows([{ id: 7 }, { id: FIXED_CONFIG_ID }]).map((r) => r.id), [FIXED_CONFIG_ID])
  })
})
