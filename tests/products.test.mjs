// Removing / deactivating products: the removal must sync, survive a pull, and hide
// the product from sales screens without breaking old sales.
import { describe, it, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { db, server, resetServer, useDevice, forgetDevices, sync, sale, uuid } from './helpers/device.mjs'
import { isProductActive, activeProducts } from '../src/utils/productInfo.js'
import { removeProduct } from '../src/db/productOps.js'
import { searchAll } from '../src/utils/search.js'

before(async () => { await db.open() })
beforeEach(() => { resetServer(); forgetDevices() })

const prod = (n, name, extra = {}) => ({
  id: uuid(n), name, sku: `P${n}`, cost_price: 10, selling_price: 20, wholesale_price: 15,
  qty_warehouse: 0, qty_store: 5, active: 1, updated_at: new Date().toISOString(), synced: 0, ...extra,
})
// What Postgres hands back for a BOOLEAN column: true / false, not 1 / 0.
const asPostgres = () => { for (const r of server.tables.products.values()) r.active = !(r.active === 0 || r.active === false) }

describe('isProductActive', () => {
  it('only an explicit 0 or false means inactive', () => {
    assert.equal(isProductActive({ active: 0 }), false)
    assert.equal(isProductActive({ active: false }), false)
    assert.equal(isProductActive({ active: 1 }), true)
    assert.equal(isProductActive({ active: true }), true)
    assert.equal(isProductActive({}), true)           // old rows without the field
    assert.equal(isProductActive({ active: undefined }), true)
    assert.equal(isProductActive({ active: null }), true)
    assert.equal(isProductActive(undefined), true)
  })
  it('activeProducts hides inactive and keeps active / undefined, in order', () => {
    const list = [{ id: 1, active: 1 }, { id: 2, active: 0 }, { id: 3 }, { id: 4, active: false }, { id: 5, active: true }]
    assert.deepEqual(activeProducts(list).map((p) => p.id), [1, 3, 5])
    assert.deepEqual(activeProducts(undefined), [])
  })
})

describe('removing a product', () => {
  it('stays inactive after a sync that returns a Postgres-style false (does not come back)', async () => {
    await useDevice('A')
    await db.products.put(prod(1, 'Widget')); await sync()
    assert.equal(await removeProduct(uuid(1)), true)
    assert.ok(await db.products.get(uuid(1)), 'the row is kept, not deleted')
    assert.equal((await db.products.get(uuid(1))).synced, 0)
    assert.equal(await sync(), null)
    assert.equal(server.tables.products.get(uuid(1)).active, 0)   // the removal reached the server
    asPostgres()
    assert.equal(await sync(), null)
    const p = await db.products.get(uuid(1))
    assert.equal(p.active, false)
    assert.equal(isProductActive(p), false)
    assert.equal(activeProducts(await db.products.toArray()).length, 0)
  })
  it('reaches a second device', async () => {
    await useDevice('A')
    await db.products.put(prod(1, 'Widget')); await sync()
    await useDevice('B'); await sync()
    assert.equal(isProductActive(await db.products.get(uuid(1))), true)
    await useDevice('A'); await removeProduct(uuid(1)); await sync(); asPostgres()
    await useDevice('B'); await sync()
    assert.equal(isProductActive(await db.products.get(uuid(1))), false)
  })
  it('a re-activated product shows active again everywhere', async () => {
    await useDevice('A')
    await db.products.put(prod(1, 'Widget')); await sync()
    await removeProduct(uuid(1)); await sync(); asPostgres(); await sync()
    const p = await db.products.get(uuid(1))
    await db.products.put({ ...p, active: 1, updated_at: new Date(Date.now() + 1000).toISOString(), synced: 0 })
    await sync(); asPostgres()
    await useDevice('B'); await sync()
    assert.equal(isProductActive(await db.products.get(uuid(1))), true)
    await useDevice('A'); await sync()
    assert.equal(isProductActive(await db.products.get(uuid(1))), true)
  })
})

describe('inactive products and old records', () => {
  it('an old sale still resolves the inactive product\'s name and keeps its stock in totals', async () => {
    await useDevice('A')
    await db.products.put(prod(1, 'Old Part', { active: 0, qty_store: 7 }))
    await db.sales.put(sale(uuid(50), '2026-11-05'))
    await db.sale_items.put({ id: uuid(51), sale_id: uuid(50), product_id: uuid(1), quantity: 1, unit_price: 20, subtotal: 20 })
    const products = await db.products.toArray()        // what SaleDetail / invoices / reports read
    const byId = new Map(products.map((p) => [p.id, p]))
    assert.equal(byId.get(uuid(1)).name, 'Old Part')
    const stock = products.reduce((s, p) => s + (p.qty_store ?? 0), 0)
    assert.equal(stock, 7)                              // reports still count it
    assert.equal(activeProducts(products).length, 0)    // pickers do not offer it
  })
  it('global search hides inactive products but finds active and old (no flag) ones', async () => {
    await useDevice('A')
    await db.products.bulkPut([
      prod(1, 'Brake pad active'), prod(2, 'Brake pad removed', { active: 0 }),
      prod(3, 'Brake pad boolean false', { active: false }), prod(4, 'Brake pad legacy', { active: undefined }),
    ])
    const r = await searchAll('brake pad')
    assert.deepEqual(r.products.map((x) => x.title).sort(), ['Brake pad active', 'Brake pad legacy'])
  })
})
