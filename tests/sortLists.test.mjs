// Newest-first ordering for Purchases, Returns, Payments and Expenses,
// using the same range query each list screen runs.
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { db, wipe, uuid } from './helpers/device.mjs'
import {
  sortNewestFirst,
  sortPurchasesNewestFirst,
  sortReturnsNewestFirst,
  sortPaymentsNewestFirst,
  sortExpensesNewestFirst,
} from '../src/utils/sortNewest.js'

const range = (table) => db[table].where('date').between('2026-11-01', '2026-12-31', true, true)
const dates = ['2026-11-25', '2026-12-16', '2026-12-01']
const NEWEST = ['2026-12-16', '2026-12-01', '2026-11-25']

describe('shared helper', () => {
  it('date desc, then created_at, then updated_at, then id', () => {
    const rows = [
      { id: 'a', date: '2026-12-16', updated_at: '2026-12-16T08:00:00Z' },
      { id: 'b', date: '2026-12-16', created_at: '2026-12-16T15:00:00Z' },
      { id: 'c', date: '2026-12-16', updated_at: '2026-12-16T09:00:00Z' },
      { id: 'd', date: '2026-12-16' },
      { id: 'e', date: '2026-12-16' },
    ]
    assert.deepEqual(sortNewestFirst(rows).map((r) => r.id), ['b', 'c', 'a', 'e', 'd'])
  })
  it('does not mutate its input and keeps every row', () => {
    const rows = [{ id: 'x', date: '2026-12-01' }, { id: 'y', date: '2026-12-02' }]
    const copy = JSON.stringify(rows)
    assert.equal(sortNewestFirst(rows).length, 2)
    assert.equal(JSON.stringify(rows), copy)
  })
  it('can sort by another date field', () => {
    const rows = [{ id: 'a', d: '2026-01-01' }, { id: 'b', d: '2026-02-01' }]
    assert.deepEqual(sortNewestFirst(rows, 'd').map((r) => r.id), ['b', 'a'])
  })
})

describe('list order from the real Dexie queries', () => {
  beforeEach(wipe)

  it('Purchases: newest first, total unchanged', async () => {
    await db.purchases.bulkPut(dates.map((date, i) => ({ id: uuid(i + 1), date, total: 100 * (i + 1) })))
    const rows = await range('purchases').toArray().then(sortPurchasesNewestFirst)
    assert.deepEqual(rows.map((r) => r.date), NEWEST)
    assert.equal(rows.reduce((s, r) => s + r.total, 0), 600)
  })

  it('Returns: newest first, total unchanged', async () => {
    await db.returns.bulkPut(dates.map((date, i) => ({ id: uuid(i + 1), date, total_refund: 50 * (i + 1) })))
    const rows = await range('returns').toArray().then(sortReturnsNewestFirst)
    assert.deepEqual(rows.map((r) => r.date), NEWEST)
    assert.equal(rows.length, 3)
  })

  it('Payments: newest first, deleted ones still excluded', async () => {
    await db.payments.bulkPut([
      ...dates.map((date, i) => ({ id: uuid(i + 1), date, amount: 10 * (i + 1) })),
      { id: uuid(9), date: '2026-12-20', amount: 999, deleted: true },
    ])
    const rows = await range('payments').filter((p) => !p.deleted).toArray().then(sortPaymentsNewestFirst)
    assert.deepEqual(rows.map((r) => r.date), NEWEST)
    assert.equal(rows.reduce((s, r) => s + r.amount, 0), 60)
  })

  it('Expenses: newest first, same-day ties by updated_at then id', async () => {
    await db.expenses.bulkPut([
      { id: uuid(1), date: '2026-12-16', category: 'Rent', amount: 1, updated_at: '2026-12-16T08:00:00Z' },
      { id: uuid(2), date: '2026-12-16', category: 'Rent', amount: 2, updated_at: '2026-12-16T12:00:00Z' },
      { id: uuid(3), date: '2026-11-25', category: 'Rent', amount: 3 },
    ])
    const rows = await range('expenses').toArray().then(sortExpensesNewestFirst)
    assert.deepEqual(rows.map((r) => r.id), [uuid(2), uuid(1), uuid(3)])
    assert.equal(rows.reduce((s, r) => s + r.amount, 0), 6)
  })
})
