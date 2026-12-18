import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { rmbToRwf, parseMoney, formatMoneyInput, digitsBefore, caretAfterDigits, applyMoneyEdit, insertedText } from '../src/utils/moneyInput.js'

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

// Keystroke-by-keystroke model of the MoneyInput box: the box shows the formatted
// value (a typed dot is never shown), the caret is at the end, and every edit goes
// through applyMoneyEdit exactly like the component's change handler.
function box() {
  let value = ''
  let dotAt = null
  const shown = () => formatMoneyInput(value)
  const edit = (text, extra = {}) => {
    const before = shown()
    const r = applyMoneyEdit({ text, shown: before, caretDigits: digitsBefore(text, text.length), dotAt, ...extra })
    dotAt = r.dotAt
    if (!r.ignore) value = r.value
  }
  return {
    type(keys) { for (const k of keys) edit(shown() + k); return this },
    backspace() { edit(shown().slice(0, -1)); return this },
    paste(text) { edit(text, { pasted: true }); return this },
    clear() { edit(''); return this },
    focus() { dotAt = null; return this },
    get value() { return value },
    get shown() { return shown() },
  }
}

describe('MoneyInput keystrokes (decimal part is dropped, never added)', () => {
  it('typing 13500.5 gives 13,500 (not 135,005)', () => {
    const b = box().type('13500')
    assert.equal(b.shown, '13,500')
    b.type('.')
    assert.equal(b.value, 13500)
    b.type('5')
    assert.equal(b.value, 13500)
    assert.equal(b.shown, '13,500')
  })
  it('typing 13500.99 gives 13,500 (cut off, not rounded)', () => {
    assert.equal(box().type('13500.99').value, 13500)
  })
  it('typing 0.5 gives 0', () => {
    const b = box().type('0.5')
    assert.equal(b.value, 0)
    assert.equal(b.shown, '0')
  })
  it('a leading dot swallows the digits after it', () => {
    assert.equal(box().type('.5').value, '')
  })
  it('pasting "1,234.9" gives 1,234', () => {
    assert.equal(box().paste('1,234.9').value, 1234)
  })
  it('pasting "1.234,5" never makes the amount bigger than what was pasted', () => {
    const v = box().paste('1.234,5').value
    assert.ok(v <= 1234, `got ${v}`)
  })
  it('after a paste the box accepts digits again', () => {
    assert.equal(box().type('9.9').paste('1,234.9').type('5').value, 12345)
  })
  it('backspace leaves the decimal part: following digits count again', () => {
    const b = box().type('13500.')
    b.backspace()
    assert.equal(b.value, 1350)
    b.type('7')
    assert.equal(b.value, 13507)
  })
  it('clearing the box and retyping starts fresh', () => {
    const b = box().type('13500.5')
    b.clear()
    assert.equal(b.value, '')
    b.type('250')
    assert.equal(b.value, 250)
  })
  it('focusing the box again starts fresh', () => {
    const b = box().type('13500.5').focus().type('7')
    assert.equal(b.value, 135007)
  })
  it('a digit typed BEFORE the dot position still works', () => {
    const b = box().type('1350.')
    // caret in the middle: "1,350" -> insert 9 after the first digit -> "19,350"
    const r = applyMoneyEdit({ text: '19,350', shown: '1,350', caretDigits: 2, dotAt: 4 })
    assert.equal(r.value, 19350)
    assert.equal(r.dotAt, 5)
    assert.equal(b.value, 1350)
  })
  it('plain typing without any dot is unchanged', () => {
    assert.equal(box().type('15000').value, 15000)
    assert.equal(box().type('1234567').shown, '1,234,567')
  })
})

describe('MoneyInput ignores invalid characters', () => {
  // The user selects the whole value and types over it: the box reports just the new text.
  it('insertedText finds what was added', () => {
    assert.equal(insertedText('13,500', 'a'), 'a')
    assert.equal(insertedText('13,500', '13,5x00'), 'x')
    assert.equal(insertedText('13,500', '13,50'), '')
    assert.equal(insertedText('13,500', ''), '')
  })
  it('selecting everything and typing a letter keeps the previous value', () => {
    const b = box().type('13500')
    const r = applyMoneyEdit({ text: 'a', shown: b.shown, caretDigits: 0, dotAt: null })
    assert.equal(r.ignore, true)
    assert.equal(r.value, 13500)
  })
  it('a symbol typed over the selection is ignored too', () => {
    for (const ch of ['x', '#', ' ', '/', '+']) {
      const r = applyMoneyEdit({ text: ch, shown: '13,500', caretDigits: 0, dotAt: null })
      assert.equal(r.ignore, true, ch)
      assert.equal(r.value, 13500)
    }
  })
  it('a letter in the middle of the number is ignored', () => {
    const r = applyMoneyEdit({ text: '13,5x00', shown: '13,500', caretDigits: 3, dotAt: null })
    assert.equal(r.ignore, true)
    assert.equal(r.value, 13500)
  })
  it('a pasted block of letters is ignored, but "12abc" keeps its digits', () => {
    assert.equal(applyMoneyEdit({ text: 'abc', shown: '13,500', caretDigits: 0, pasted: true }).ignore, true)
    const r = applyMoneyEdit({ text: '12abc', shown: '13,500', caretDigits: 5, pasted: true })
    assert.equal(r.ignore, false)
    assert.equal(r.value, 12)
  })
  it('a digit typed over the selection replaces the value; backspace still empties it', () => {
    assert.equal(applyMoneyEdit({ text: '7', shown: '13,500', caretDigits: 1 }).value, 7)
    const del = applyMoneyEdit({ text: '', shown: '13,500', caretDigits: 0 })
    assert.equal(del.ignore, false)
    assert.equal(del.value, '')
  })
  it('a minus sign is only valid when negatives are allowed', () => {
    assert.equal(applyMoneyEdit({ text: '-', shown: '5', caretDigits: 0, allowNegative: false }).ignore, true)
    assert.equal(applyMoneyEdit({ text: '-', shown: '5', caretDigits: 0, allowNegative: true }).ignore, false)
  })
  it('letters never change the amount while typing digits', () => {
    const b = box().type('13')
    b.type('a')
    b.type('500')
    assert.equal(b.value, 13500)
  })
})
