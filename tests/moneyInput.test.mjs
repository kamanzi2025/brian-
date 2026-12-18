import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { rmbToRwf, parseMoney, formatMoneyInput, digitsBefore, caretAfterDigits } from '../src/utils/moneyInput.js'

describe('parseMoney', () => {
  it('typed and pasted whole numbers', () => {
    assert.equal(parseMoney('15000'), 15000)
    assert.equal(parseMoney('15,000'), 15000)
    assert.equal(parseMoney('1,234,567'), 1234567)
  })
  it('drops a decimal part', () => {
    assert.equal(parseMoney('1.5'), 1)
    assert.equal(parseMoney('15,000.75'), 15000)
    assert.equal(parseMoney('15.'), 15)
    assert.equal(parseMoney('.5'), '')
  })
  it('empty and junk give an empty box', () => {
    assert.equal(parseMoney(''), '')
    assert.equal(parseMoney(null), '')
    assert.equal(parseMoney('abc'), '')
  })
  it('zero and leading zeros', () => {
    assert.equal(parseMoney('0'), 0)
    assert.equal(parseMoney('007'), 7)
    assert.equal(parseMoney('0015,000'), 15000)
  })
  it('negative only where allowed', () => {
    assert.equal(parseMoney('-500'), 500)
    assert.equal(parseMoney('-500', { allowNegative: true }), -500)
    assert.equal(parseMoney('-', { allowNegative: true }), '')
    assert.equal(parseMoney('-0', { allowNegative: true }), 0)
  })
})

describe('formatMoneyInput', () => {
  it('adds commas, empty stays empty, 0 stays 0', () => {
    assert.equal(formatMoneyInput(15000), '15,000')
    assert.equal(formatMoneyInput('15000'), '15,000')
    assert.equal(formatMoneyInput(''), '')
    assert.equal(formatMoneyInput(null), '')
    assert.equal(formatMoneyInput(0), '0')
    assert.equal(formatMoneyInput(-641000), '-641,000')
  })
  it('an existing decimal is only rounded for display', () => {
    assert.equal(formatMoneyInput(1234.5), '1,235')
  })
  it('round trip keeps a whole stored number unchanged', () => {
    for (const n of [0, 5, 999, 1000, 15000, 383000, 12345678]) {
      assert.equal(parseMoney(formatMoneyInput(n)), n)
    }
  })
})

describe('caret helpers', () => {
  it('keeps the caret after the same digit when a comma is inserted', () => {
    // typed "1000" with caret at end → "1,000": 4 digits before caret
    assert.equal(digitsBefore('1000', 4), 4)
    assert.equal(caretAfterDigits('1,000', 4), 5)
    // caret after the first digit stays before the comma
    assert.equal(caretAfterDigits('1,000', 1), 1)
    assert.equal(caretAfterDigits('1,000', 0), 0)
  })
})

describe('rmbToRwf', () => {
  it('rounds the converted amount to a whole franc', () => {
    assert.equal(rmbToRwf(100, 195.4567), 19546)
    assert.equal(rmbToRwf(33.33, 190), 6333)
    assert.equal(rmbToRwf(10, 0.5), 5)
    assert.equal(Number.isInteger(rmbToRwf(12.34, 56.789)), true)
  })
})
