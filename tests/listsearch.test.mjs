// Page aliases for the global search + row matchers for the in-page list search boxes.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  searchPages, SEARCH_PAGES, GROUPS, matchesQuery,
  saleMatches, personMatches, expenseMatches, purchaseMatches, quotationMatches,
  returnMatches, paymentMatches, loanMatches,
} from '../src/utils/search.js'

const top = (q) => searchPages(q)[0]?.to
const has = (q, path) => searchPages(q).some((p) => p.to === path)

describe('page aliases', () => {
  it('each alias lists its page, best match first', () => {
    for (const w of ['invoice', 'invoices', 'receipt', 'receipts', 'sold', 'history']) assert.ok(has(w, '/sales'), w)
    assert.equal(top('invoice'), '/sales')
    assert.equal(top('receipts'), '/sales')
    for (const w of ['stock', 'inventory', 'parts', 'products', 'items', 'import']) assert.ok(has(w, '/products'), w)
    for (const w of ['debt', 'debts', 'owe', 'credit', 'receivables']) assert.ok(has(w, '/customers'), w)
    for (const w of ['supplier', 'vendor']) assert.ok(has(w, '/suppliers'), w)
    for (const w of ['expense', 'cost', 'rent', 'salary']) assert.ok(has(w, '/expenses'), w)
    for (const w of ['fixed', 'monthly']) assert.ok(has(w, '/fixed-expenses'), w)
    for (const w of ['loan', 'bank']) assert.ok(has(w, '/loans'), w)
    for (const w of ['report', 'profit', 'loss', 'p&l', 'cash flow', 'balance sheet']) assert.ok(has(w, '/reports'), w)
    for (const w of ['buy', 'purchase']) assert.ok(has(w, '/purchases'), w)
    for (const w of ['quote', 'quotation']) assert.ok(has(w, '/quotations'), w)
    for (const w of ['return', 'refund']) assert.ok(has(w, '/returns'), w)
    assert.ok(has('transfer', '/stock/transfer'))
  })
  it('names still work, nonsense finds nothing, every alias list is non-empty', () => {
    assert.equal(top('customers'), '/customers')
    assert.deepEqual(searchPages('zzzqqq'), [])
    assert.ok(SEARCH_PAGES.every((p) => p.aliases.length > 0))
  })
  it('Pages group is shown first', () => {
    assert.equal(GROUPS[0].key, 'pages')
  })
})

describe('list matchers', () => {
  const sale = { id: '7acbd123-0000', date: '2026-12-10', total: 29000, payment_method: 'cash' }
  it('matchesQuery: partial, case-insensitive, every word, empty = all', () => {
    assert.ok(matchesQuery('', 'x'))
    assert.ok(matchesQuery('BRA pad', 'Brake Pad Front'))
    assert.ok(!matchesQuery('brake rotor', 'Brake Pad Front'))
  })
  it('sales: invoice no, customer, date, amount with/without commas, items', () => {
    assert.ok(saleMatches('7acb', sale, 'Jean Claude'))
    assert.ok(saleMatches('jean', sale, 'Jean Claude'))
    assert.ok(saleMatches('2026-12', sale, 'x'))
    assert.ok(saleMatches('29000', sale, 'x'))
    assert.ok(saleMatches('29,000', sale, 'x'))
    assert.ok(!saleMatches('30000', sale, 'x'))
    assert.ok(saleMatches('bp-1234', sale, 'x', 'Brake Pad BP-1234'))
    assert.ok(!saleMatches('bp-9999', sale, 'x', 'Brake Pad BP-1234'))
  })
  it('people, expenses, purchases, quotations, returns, payments, loans', () => {
    assert.ok(personMatches('0788', { name: 'A', phone: '0788111' }))
    assert.ok(!personMatches('null', { name: 'A', phone: null }))
    assert.ok(personMatches('15,000', { name: 'A', balance_owed: 15000 }))
    assert.ok(expenseMatches('taxi', { description: 'Taxi to port', amount: 5 }))
    assert.ok(expenseMatches('15000', { category: 'Rent', amount: 15000 }))
    assert.ok(purchaseMatches('shenzhen', { total: 1, date: 'd' }, 'Shenzhen Parts'))
    assert.ok(quotationMatches('1,000', { total: 1000, status: 'draft' }, 'Jean'))
    assert.ok(returnMatches('7ACBD123', { original_sale_id: '7acbd123-0000', total: 1 }))
    assert.ok(paymentMatches('received', { direction: 'in', amount: 1 }))
    assert.ok(loanMatches('equity', { name: 'Equity Bank loan', monthly_amount: 5 }))
    assert.ok(!loanMatches('zzz', { name: 'Equity Bank loan', monthly_amount: 5 }))
  })
})

describe('sales list search: words match from the start of a word', () => {
  const S = (id, date, total, pm) => ({ id, date, total, payment_method: pm })
  const one = S('7acbd123-0000-4000-9000-000000000001', '2026-12-16', 29000, 'cash')
  const money = S('b0b0b0b0-0000-4000-9000-000000000002', '2026-12-10', 5000, 'mobile_money')
  const sales = [
    [one, 'TEST Customer One'],
    [money, 'Walk-in customer'],
    [S('c1c1c1c1-0000-4000-9000-000000000003', '2026-11-02', 700, 'credit'), 'TEST Customer Two'],
  ]
  const find = (q, items = {}) => sales.filter(([s, c]) => saleMatches(q, s, c, items[s.id] ?? '')).map(([s]) => s.id.slice(0, 2))

  it('"customer one" finds only Customer One, not "one" inside "money"', () => {
    assert.deepEqual(find('customer one'), ['7a'])
    assert.ok(!saleMatches('one', money, 'Walk-in customer'))
    assert.ok(saleMatches('money', money, 'Walk-in customer'))
    assert.ok(saleMatches('mobile money', money, 'x'))
  })
  it('partial part numbers: each hyphen or space starts a new word', () => {
    assert.ok(saleMatches('1001', one, 'x', 'Brake Pad BP-1001'))
    assert.ok(saleMatches('bp-1001', one, 'x', 'Brake Pad BP-1001'))
    assert.ok(saleMatches('BP-10', one, 'x', 'Brake Pad BP-1001'))
    assert.ok(saleMatches('pad', one, 'x', 'Brake Pad BP-1001'))
    assert.ok(!saleMatches('rake', one, 'x', 'Brake Pad BP-1001'))
  })
  it('amounts with or without commas, dates, partial dates, invoice numbers (any case)', () => {
    assert.ok(saleMatches('29000', one, 'x') && saleMatches('29,000', one, 'x'))
    assert.ok(!saleMatches('30000', one, 'x'))
    assert.ok(saleMatches('2026-12-16', one, 'x') && saleMatches('2026-12', one, 'x'))
    assert.ok(saleMatches('7ACBD123', one, 'x') && saleMatches('7acbd123', one, 'x') && saleMatches('7acb', one, 'x'))
  })
  it('two-word AND matching and empty query', () => {
    assert.ok(saleMatches('jean cash', one, 'Jean Claude'))
    assert.ok(!saleMatches('jean credit', one, 'Jean Claude'))
    assert.ok(saleMatches('', one, 'x'))
  })
})
