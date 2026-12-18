// Global search over the local database (in-memory Dexie).
import { describe, it, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { db, wipe, sale, expense, uuid } from './helpers/device.mjs'
import { searchAll, searchPages, invoiceNumber } from '../src/utils/search.js'

const S1 = uuid(1) // invoice 00000000
const S2 = '7acbd123-0000-4000-9000-000000000002' // invoice 7ACBD123
const S3 = 'b0b0b0b0-0000-4000-9000-000000000003'

beforeEach(async () => {
  await wipe()
  await db.products.bulkPut([
    { id: 'p1', name: 'Brake Pad Front', sku: 'BP-1234', oem_number: 'OEM-77', description: 'ceramic pads', barcode: '600111', category: 'Brakes', vehicle_makes: 'Toyota', vehicle_models: 'Corolla' },
    { id: 'p2', name: 'Oil Filter', sku: 'OF-9', category: 'Filters' },
  ])
  await db.customers.bulkPut([
    { id: 'c1', name: 'Jean Claude', phone: '0788111222' },
    { id: 'c2', name: 'Old Customer', phone: '0780000000', deleted: true },
  ])
  await db.suppliers.put({ id: 's1', name: 'Shenzhen Parts Ltd', phone: '+8613800' })
  await db.sales.bulkPut([
    sale(S1, '2026-12-16', { customer_id: 'c1', total: 29000, subtotal: 29000 }),
    sale(S2, '2026-12-10', { total: 500000 }),
    sale(S3, '2026-12-11', { total: 12000, voided: 1 }),
  ])
  await db.sale_items.bulkPut([
    { id: 'i1', sale_id: S1, product_id: 'p1', quantity: 1, unit_price: 29000 },
    { id: 'i2', sale_id: S2, product_id: 'p2', quantity: 2, unit_price: 250000 },
  ])
  await db.expenses.bulkPut([
    { ...expense('e1', '2026-12-03', 'Transport', 15000), description: 'Taxi to port' },
    { ...expense('e2', '2026-12-04', 'Rent', 100000), deleted: true },
  ])
})
before(() => db.open())

const ids = (rows) => rows.map((r) => r.id)

describe('global search', () => {
  it('invoice number: formula is the first 8 chars of the id, upper-case', () => {
    assert.equal(invoiceNumber({ id: S2 }), '7ACBD123')
  })
  it('finds a sale by invoice number, any case, partial', async () => {
    assert.deepEqual(ids((await searchAll('7acbd1')).sales), [S2])
    assert.deepEqual(ids((await searchAll('#7ACBD123')).sales), [S2])
  })
  it('finds a sale by part number, oem number and item name', async () => {
    for (const q of ['bp-12', 'oem-77', 'brake pad', 'ceramic']) {
      assert.deepEqual(ids((await searchAll(q)).sales), [S1], q)
    }
  })
  it('amount matches with and without commas', async () => {
    assert.deepEqual(ids((await searchAll('29000')).sales), [S1])
    assert.deepEqual(ids((await searchAll('29,000')).sales), [S1])
  })
  it('finds a sale by customer name, and walk-in sales by "walk"', async () => {
    assert.deepEqual(ids((await searchAll('claude')).sales), [S1])
    assert.ok(ids((await searchAll('walk-in')).sales).includes(S2))
  })
  it('finds a sale by date as typed', async () => {
    assert.deepEqual(ids((await searchAll('2026-12-16')).sales), [S1])
  })
  it('voided sales are shown but labelled; deleted records are hidden', async () => {
    const r = await searchAll('12,000')
    assert.equal(r.sales.length, 1)
    assert.equal(r.sales[0].voided, true)
    assert.equal((await searchAll('old customer')).customers.length, 0)
    assert.equal((await searchAll('rent')).expenses.length, 0)
  })
  it('products: name, barcode, category, vehicle make/model', async () => {
    for (const q of ['brake', '600111', 'brakes', 'toyota', 'corolla']) {
      assert.deepEqual(ids((await searchAll(q)).products), ['p1'], q)
    }
  })
  it('customers and suppliers by name and phone', async () => {
    assert.deepEqual(ids((await searchAll('0788111')).customers), ['c1'])
    assert.deepEqual(ids((await searchAll('shenzhen')).suppliers), ['s1'])
    assert.deepEqual(ids((await searchAll('+8613')).suppliers), ['s1'])
  })
  it('expenses by category, note and amount', async () => {
    assert.deepEqual(ids((await searchAll('transport')).expenses), ['e1'])
    assert.deepEqual(ids((await searchAll('taxi')).expenses), ['e1'])
    assert.deepEqual(ids((await searchAll('15,000')).expenses), ['e1'])
  })
  it('pages by menu name', async () => {
    assert.ok(searchPages('loans').some((p) => p.to === '/loans'))
    assert.ok(searchPages('fixed monthly').some((p) => p.to === '/fixed-expenses'))
    assert.ok((await searchAll('reports')).pages.some((p) => p.to === '/reports'))
  })
  it('results open the right page', async () => {
    assert.equal((await searchAll('bp-12')).products[0].to, '/products/p1/edit')
    assert.equal((await searchAll('claude')).sales[0].to, `/sales/${S1}`)
    assert.equal((await searchAll('shenzhen')).suppliers[0].to, '/suppliers/s1')
  })
  it('empty or too-short input returns nothing', async () => {
    for (const q of ['', '   ', 'b', null, undefined]) {
      const r = await searchAll(q)
      assert.equal(Object.values(r).flat().length, 0)
    }
  })
  it('no results for something that does not exist', async () => {
    const r = await searchAll('zzzqqq')
    assert.equal(Object.values(r).flat().length, 0)
  })
  it('does not write to the database', async () => {
    const before = await db.sales.toArray()
    await searchAll('brake')
    assert.deepEqual(await db.sales.toArray(), before)
  })
})

describe('search aliases for importing', () => {
  it('"import", "csv" and "upload" lead to the Stock page (product import is a pop-up there)', () => {
    for (const q of ['import', 'csv', 'upload']) {
      assert.ok(searchPages(q).some((p) => p.to === '/products'), q)
    }
  })
  it('"import" and "upload" also find More (backup Import Data)', () => {
    assert.ok(searchPages('import').some((p) => p.to === '/more'))
    assert.ok(searchPages('upload').some((p) => p.to === '/more'))
  })
})
