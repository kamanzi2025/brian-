// Sales list ordering: newest first.
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { db, wipe, sale, uuid } from './helpers/device.mjs'
import { sortSalesNewestFirst } from '../src/utils/sortSales.js'

describe('sales list order', () => {
  it('sorts by date descending', () => {
    const rows = [{ id: 'a', date: '2026-11-25' }, { id: 'b', date: '2026-12-16' }, { id: 'c', date: '2026-12-01' }]
    assert.deepEqual(sortSalesNewestFirst(rows).map((r) => r.id), ['b', 'c', 'a'])
  })
  it('same date: created_at descending', () => {
    const rows = [
      { id: 'a', date: '2026-12-16', created_at: '2026-12-16T08:00:00Z' },
      { id: 'b', date: '2026-12-16', created_at: '2026-12-16T15:00:00Z' },
    ]
    assert.deepEqual(sortSalesNewestFirst(rows).map((r) => r.id), ['b', 'a'])
  })
  it('same date, no created_at: uses updated_at, then id', () => {
    const rows = [
      { id: 'a', date: '2026-12-16', updated_at: '2026-12-16T08:00:00Z' },
      { id: 'b', date: '2026-12-16', updated_at: '2026-12-16T09:00:00Z' },
      { id: 'c', date: '2026-12-16' },
      { id: 'd', date: '2026-12-16' },
    ]
    assert.deepEqual(sortSalesNewestFirst(rows).map((r) => r.id), ['b', 'a', 'd', 'c'])
  })
  it('is stable and does not mutate or drop rows', () => {
    const rows = [{ id: 'x', date: '2026-12-01' }, { id: 'y', date: '2026-12-02' }]
    const copy = JSON.stringify(rows)
    const out = sortSalesNewestFirst(rows)
    assert.equal(JSON.stringify(rows), copy)
    assert.equal(out.length, 2)
  })
})

describe('sales list order from the real Dexie query', () => {
  beforeEach(wipe)
  it('range query then sort gives newest first', async () => {
    await db.sales.bulkPut([
      sale(uuid(1), '2026-11-25', { total: 100 }),
      sale(uuid(2), '2026-12-16', { total: 200 }),
      sale(uuid(3), '2026-12-01', { total: 300 }),
    ])
    const rows = await db.sales.where('date').between('2026-11-01', '2026-12-31', true, true).toArray().then(sortSalesNewestFirst)
    assert.deepEqual(rows.map((r) => r.date), ['2026-12-16', '2026-12-01', '2026-11-25'])
    assert.equal(rows.reduce((s, r) => s + r.total, 0), 600)
  })
})
