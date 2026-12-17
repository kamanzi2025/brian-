// Sync rules, run through the real sync engine and Dexie schema against an
// in-memory fake Supabase (never a real project).
import { describe, it, before, after, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import {
  db, server, resetServer, store, useDevice, forgetDevices, sync, legacyDevice, sale, loan, uuid, CFG_756,
} from './helpers/device.mjs'
import { computePL } from '../src/reports/compute.js'
import { getPresetRange } from '../src/reports/dateHelpers.js'
import { FIXED_CONFIG_ID } from '../src/db/fixedConfig.js'
import { countUnsynced } from '../src/sync/unsynced.js'

before(async () => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-17T10:00:00Z') })
  await db.open()
})
after(() => mock.timers.reset())
beforeEach(() => { resetServer(); forgetDevices() })

const configUploads = () => server.log.filter((l) => l.includes('fixed_expense_config')).length

/** Device A in today's production format: old local database holding Bryan's fixed expenses. */
async function deviceAWithOldConfig(extra = {}) {
  await useDevice('A')
  await legacyDevice(
    [{ id: 7, ...CFG_756, rent: 400000, updated_at: '2026-11-20T10:00:00Z', synced: 0, ...extra }],
    { sales: [sale(uuid(1), '2026-11-05')] }
  )
}

describe('first upload', () => {
  it('upgrading keeps the device\'s fixed expenses and queues them for upload', async () => {
    await deviceAWithOldConfig()
    const rows = await db.fixed_expense_config.toArray()
    assert.equal(rows.length, 1)
    assert.equal(rows[0].id, FIXED_CONFIG_ID)
    assert.equal(rows[0].rent, 400000)
    assert.equal(rows[0].bank_loan, 756000)
    assert.equal(rows[0].synced, 0)
  })
  it('the first sync UPLOADS them: exactly one server row with the device\'s data', async () => {
    await deviceAWithOldConfig()
    assert.equal(await sync(), null)
    assert.equal(server.tables.fixed_expense_config.size, 1)
    assert.equal(server.tables.fixed_expense_config.get(FIXED_CONFIG_ID).rent, 400000)
    assert.equal((await db.fixed_expense_config.toArray())[0].synced, 1)
  })
  it('an old row with a random uuid id is also uploaded under the shared id', async () => {
    await useDevice('A')
    await legacyDevice([{ id: 'aaaaaaaa-0000-4000-8000-00000000000a', ...CFG_756, updated_at: '2026-11-01T00:00:00Z', synced: 0 }])
    assert.equal(await sync(), null)
    assert.ok(server.tables.fixed_expense_config.has(FIXED_CONFIG_ID))
  })
})

describe('a second device gets the same numbers', () => {
  it('empty device B downloads A\'s fixed expenses and writes nothing', async () => {
    await deviceAWithOldConfig()
    await sync()
    const uploadsBefore = configUploads()
    const a = await computePL(getPresetRange('this_month'))
    const aAll = await computePL(getPresetRange('all_time'))

    await useDevice('B')
    assert.equal(await db.fixed_expense_config.count(), 0) // the "blank browser" you saw
    assert.equal(await sync(), null)
    const rows = await db.fixed_expense_config.toArray()
    assert.equal(rows.length, 1)
    assert.equal(rows[0].rent, 400000)
    assert.equal(configUploads(), uploadsBefore, 'an empty device must not upload')
    assert.equal(server.tables.fixed_expense_config.get(FIXED_CONFIG_ID).rent, 400000)

    assert.equal((await computePL(getPresetRange('this_month'))).fixedExpenses, a.fixedExpenses)
    assert.equal((await computePL(getPresetRange('all_time'))).fixedExpenses, aAll.fixedExpenses)
  })
})

describe('an empty or broken server can never wipe a device', () => {
  it('syncing against an empty server keeps local fixed expenses, loans and sales', async () => {
    await deviceAWithOldConfig()
    await sync()
    await db.loans.put(loan(uuid(20), 'Local loan', 50000, '2026-11-01', null))
    const before = [await db.fixed_expense_config.count(), await db.loans.count(), await db.sales.count()]
    resetServer()                                  // brand-new empty server
    store.delete('autoparts_pullCursors_v2')       // pull everything, like a first sync
    assert.equal(await sync(), null)
    assert.deepEqual([await db.fixed_expense_config.count(), await db.loans.count(), await db.sales.count()], before)
    assert.equal((await db.fixed_expense_config.toArray())[0].rent, 400000)
  })
  it('a server without migration v8 fails safe: error names the tables, other tables still sync, local data stays queued', async () => {
    resetServer({ v8: false })
    await deviceAWithOldConfig()
    await db.sales.put(sale(uuid(99), '2026-12-10'))
    const error = await sync()
    assert.match(error, /fixed_expense_config/)
    assert.match(error, /loans/)
    assert.ok(server.tables.sales.size >= 1, 'sales still uploaded')
    const row = await db.fixed_expense_config.get(FIXED_CONFIG_ID)
    assert.equal(row.rent, 400000)
    assert.equal(row.synced, 0)
  })
  it('a local row waiting to upload is not overwritten by what the server holds', async () => {
    await deviceAWithOldConfig()
    await sync()
    await useDevice('B'); await sync()
    await db.fixed_expense_config.update(FIXED_CONFIG_ID, { rent: 555000, synced: 0 })
    await useDevice('A')
    await db.fixed_expense_config.update(FIXED_CONFIG_ID, { rent: 111000, synced: 0 })
    await sync()                                   // A uploads 111000
    await useDevice('B')
    await sync()                                   // B uploads its edit first, then pulls
    assert.equal((await db.fixed_expense_config.get(FIXED_CONFIG_ID)).rent, 555000)
  })
})

describe('loans sync and soft deletes reach every device', () => {
  it('A adds, B receives; A removes, B sees it removed and reports stop charging it', async () => {
    await useDevice('A')
    await db.loans.put(loan(uuid(30), 'Bank X', 300000, '2026-10-01', null, { synced: 0 }))
    await db.sales.put(sale(uuid(1), '2026-10-05'))
    await sync()

    await useDevice('B')
    await sync()
    assert.equal((await db.loans.get(uuid(30))).monthly_amount, 300000)
    const charged = (await computePL(getPresetRange('all_time'))).fixedExpenses
    assert.equal(charged, 3 * 300000)

    await useDevice('A')
    await db.loans.update(uuid(30), { deleted: true, updated_at: new Date().toISOString(), synced: 0 })
    await sync()

    await useDevice('B')
    await sync()
    assert.equal((await db.loans.get(uuid(30))).deleted, true)
    assert.equal((await computePL(getPresetRange('all_time'))).fixedExpenses, 0)
  })
  it('the removed loan is kept (soft delete), never hard-deleted on the server', async () => {
    await useDevice('A')
    await db.loans.put(loan(uuid(31), 'Bank Y', 1, '2026-10-01', null, { synced: 0 }))
    await sync()
    await db.loans.update(uuid(31), { deleted: true, synced: 0, updated_at: new Date().toISOString() })
    await sync()
    assert.equal(server.tables.loans.get(uuid(31)).deleted, true)
  })
})

describe('two devices that both had their own old settings', () => {
  it('end up with ONE server row and the same value everywhere', async () => {
    await useDevice('A')
    await legacyDevice([{ id: 'aaaaaaaa-0000-4000-8000-00000000000a', ...CFG_756, rent: 100000, updated_at: '2026-11-01T00:00:00Z', synced: 0 }])
    await sync()
    await useDevice('B')
    await legacyDevice([{ id: 'bbbbbbbb-0000-4000-8000-00000000000b', ...CFG_756, rent: 222000, updated_at: '2026-11-02T00:00:00Z', synced: 0 }])
    await sync()
    assert.equal(server.tables.fixed_expense_config.size, 1)
    await useDevice('A'); await sync()
    await useDevice('B'); await sync()
    const b = (await db.fixed_expense_config.toArray())
    await useDevice('A')
    const a = (await db.fixed_expense_config.toArray())
    assert.equal(a.length, 1)
    assert.equal(b.length, 1)
    assert.equal(a[0].rent, b[0].rent)
  })
})

describe('unsynced counter (Home banner)', () => {
  it('counts loans and the shared fixed-expense row until they upload, but not stray config rows', async () => {
    await useDevice('A')
    assert.equal(await countUnsynced(), 0)
    await db.loans.put(loan(uuid(40), 'Bank Y', 100000, '2026-10-01', null, { synced: 0 }))
    await db.fixed_expense_config.put({ id: FIXED_CONFIG_ID, ...CFG_756, updated_at: '2026-12-01T00:00:00Z', synced: 0 })
    await db.fixed_expense_config.put({ id: 7, ...CFG_756, updated_at: '2026-12-01T00:00:00Z', synced: 0 }) // never pushed
    assert.equal(await countUnsynced(), 2)
    assert.equal(await sync(), null)
    assert.equal(await db.loans.where('synced').equals(0).count(), 0)
  })
})
