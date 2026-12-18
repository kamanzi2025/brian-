// Record Payment routing, error order, New Return Find, labels.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { supplierPaymentTarget, initialPayment, PAYMENT_ROUTE } from '../src/utils/paymentRoute.js'
import { paymentError, expenseError } from '../src/utils/formErrors.js'
import { findSaleByLookup, normalizeSaleLookup } from '../src/utils/saleLookup.js'
import { paymentMethodLabel } from '../src/utils/labels.js'

describe('Record Payment route', () => {
  it('from a purchase or supplier: Paid to Supplier with that supplier, no amount', () => {
    const t = supplierPaymentTarget('sup-1')
    assert.equal(t.to, PAYMENT_ROUTE)
    assert.deepEqual(t.options.state, { direction: 'out', supplierId: 'sup-1' })
    assert.deepEqual(initialPayment(t.options.state), { direction: 'out', supplierId: 'sup-1' })
    assert.ok(!('amount' in t.options.state))
  })
  it('plain entry keeps the default (received from customer)', () => {
    assert.deepEqual(initialPayment(undefined), { direction: 'in', supplierId: null })
    assert.deepEqual(initialPayment(null), { direction: 'in', supplierId: null })
    assert.deepEqual(initialPayment({}), { direction: 'in', supplierId: null })
  })
  it('old-style state with only a supplierId still opens as Paid to Supplier', () => {
    assert.deepEqual(initialPayment({ supplierId: 's' }), { direction: 'out', supplierId: 's' })
  })
})

describe('error order: the missing choice comes before the amount', () => {
  it('payment in: customer first', () => {
    assert.equal(paymentError({ direction: 'in', customer: null, supplier: null, amount: '' }), 'Select a customer.')
    assert.equal(paymentError({ direction: 'in', customer: { id: 1 }, supplier: null, amount: '' }), 'Enter a valid amount.')
  })
  it('payment out: supplier first', () => {
    assert.equal(paymentError({ direction: 'out', customer: null, supplier: null, amount: '0' }), 'Select a supplier.')
    assert.equal(paymentError({ direction: 'out', customer: null, supplier: { id: 1 }, amount: '0' }), 'Enter a valid amount.')
    assert.equal(paymentError({ direction: 'out', customer: null, supplier: { id: 1 }, amount: '5' }), null)
  })
  it('expense: category first', () => {
    assert.equal(expenseError({ category: '', amount: '' }), 'Select a category.')
    assert.equal(expenseError({ category: 'Rent', amount: '' }), 'Enter a valid amount.')
    assert.equal(expenseError({ category: 'Rent', amount: '-3' }), 'Enter a valid amount.')
    assert.equal(expenseError({ category: 'Rent', amount: '100' }), null)
  })
})

describe('New Return Find', () => {
  const sales = [{ id: '7acbd123-0000-4000-9000-000000000001' }, { id: 'b0b0b0b0-0000-4000-9000-000000000002' }]
  it('accepts the invoice number in upper or lower case, ignoring spaces', () => {
    for (const q of ['7ACBD123', '7acbd123', '  7ACBD123 ', ' 7aCbD123']) assert.equal(findSaleByLookup(sales, q)?.id, sales[0].id, q)
  })
  it('accepts a full id in any case and returns null when nothing matches', () => {
    assert.equal(findSaleByLookup(sales, sales[1].id.toUpperCase())?.id, sales[1].id)
    assert.equal(findSaleByLookup(sales, 'ZZZZ'), null)
    assert.equal(findSaleByLookup(sales, '   '), null)
    assert.equal(normalizeSaleLookup('  AbC '), 'abc')
  })
})

describe('payment method labels', () => {
  it('readable, never the raw code', () => {
    assert.equal(paymentMethodLabel('mobile_money'), 'Mobile Money')
    assert.equal(paymentMethodLabel('cash'), 'Cash')
    assert.equal(paymentMethodLabel('credit'), 'Credit')
    assert.equal(paymentMethodLabel('other_thing'), 'other thing')
    assert.equal(paymentMethodLabel(null), '')
  })
})
