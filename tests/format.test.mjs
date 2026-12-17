// Money display: whole francs everywhere, display only.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { fmt, fmtWhole, fmtExact, fmtRate } from '../src/utils/format.js'

describe('fmt (whole francs)', () => {
  it('shows whole numbers with thousands separators', () => {
    assert.equal(fmt(383000), '383,000')
    assert.equal(fmt(1234567), '1,234,567')
  })
  it('keeps the minus sign on negatives', () => {
    assert.equal(fmt(-641000), '-641,000')
  })
  it('zero and empty values show 0', () => {
    for (const v of [0, null, undefined, NaN, '']) assert.equal(fmt(v), '0')
  })
  it('rounds only for display: 1234.5 → 1,235, 1234.4 → 1,234', () => {
    assert.equal(fmt(1234.5), '1,235')
    assert.equal(fmt(1234.4), '1,234')
    assert.equal(fmt(-1234.5), '-1,235')
  })
  it('a tiny negative never prints as -0', () => {
    assert.equal(fmt(-0.4), '0')
    assert.equal(fmt(-0), '0')
  })
  it('does not change the value it is given', () => {
    const total = 1234.56
    fmt(total)
    assert.equal(total, 1234.56)
  })
  it('fmtWhole is the same helper', () => {
    assert.equal(fmtWhole(-641000), fmt(-641000))
  })
})

describe('fmtExact (invoices)', () => {
  it('whole amounts have no decimals, fractional ones keep two', () => {
    assert.equal(fmtExact(383000), '383,000')
    assert.equal(fmtExact(1234.5), '1,234.50')
    assert.equal(fmtExact(180.54), '180.54')
    assert.equal(fmtExact(-641000), '-641,000')
    assert.equal(fmtExact(0), '0')
  })
})

describe('fmtRate (exchange rates)', () => {
  it('keeps two decimals', () => {
    assert.equal(fmtRate(205.5), '205.50')
    assert.equal(fmtRate(0), '0.00')
  })
})
