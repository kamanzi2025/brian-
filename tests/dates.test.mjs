// Kigali calendar-date helpers and the report date presets.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kigaliDate, startOfMonth, endOfMonth, addDays, daysBetween, monthLabel, lastDayOfMonth } from '../src/utils/dates.js'
import { getPresetRange } from '../src/reports/dateHelpers.js'

describe('Kigali date (UTC+2, whatever the device timezone)', () => {
  it('00:30 Kigali on 16 Dec is 2026-12-16 (22:30 UTC on the 15th)', () => {
    assert.equal(kigaliDate(new Date('2026-12-15T22:30:00Z')), '2026-12-16')
  })
  it('flips to the next day exactly at 00:00 Kigali (22:00 UTC)', () => {
    assert.equal(kigaliDate(new Date('2026-12-16T21:59:59Z')), '2026-12-16')
    assert.equal(kigaliDate(new Date('2026-12-16T22:00:00Z')), '2026-12-17')
  })
  it('late evening Kigali is still the same day', () => {
    assert.equal(kigaliDate(new Date('2026-12-16T21:30:00Z')), '2026-12-16') // 23:30 Kigali
  })
  it('does not depend on the device timezone', () => {
    const original = process.env.TZ
    try {
      for (const tz of ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati', 'Africa/Kigali']) {
        process.env.TZ = tz
        assert.equal(kigaliDate(new Date('2026-12-15T22:30:00Z')), '2026-12-16', tz)
        assert.deepEqual(getPresetRange('this_month', '2026-12-17'), { from: '2026-12-01', to: '2026-12-31' }, tz)
      }
    } finally {
      if (original === undefined) delete process.env.TZ
      else process.env.TZ = original
    }
  })
})

describe('calendar arithmetic works on date strings', () => {
  it('month boundaries', () => {
    assert.equal(startOfMonth('2026-12-17'), '2026-12-01')
    assert.equal(endOfMonth('2026-12-17'), '2026-12-31')
    assert.equal(endOfMonth('2026-11-17'), '2026-11-30')
    assert.equal(endOfMonth('2028-02-10'), '2028-02-29') // leap year
    assert.equal(endOfMonth('2027-02-10'), '2027-02-28')
    assert.equal(lastDayOfMonth('2026-11'), '2026-11-30')
  })
  it('offsets cross year ends', () => {
    assert.equal(startOfMonth('2026-01-15', -1), '2025-12-01')
    assert.equal(endOfMonth('2026-12-15', 1), '2027-01-31')
  })
  it('days and labels', () => {
    assert.equal(addDays('2026-12-31', 1), '2027-01-01')
    assert.equal(daysBetween('2026-12-01', '2026-12-31'), 30)
    assert.equal(monthLabel('2026-12'), 'Dec 26')
    assert.equal(monthLabel('2026-01'), 'Jan 26')
  })
})

describe('report presets', () => {
  const today = '2026-12-17'
  it('This Month in Dec 2026 is 2026-12-01 → 2026-12-31', () => {
    assert.deepEqual(getPresetRange('this_month', today), { from: '2026-12-01', to: '2026-12-31' })
  })
  it('Last Month is 2026-11-01 → 2026-11-30 (no one-day shift to 10-31)', () => {
    assert.deepEqual(getPresetRange('last_month', today), { from: '2026-11-01', to: '2026-11-30' })
  })
  it('Last Month in January is the whole of December', () => {
    assert.deepEqual(getPresetRange('last_month', '2027-01-05'), { from: '2026-12-01', to: '2026-12-31' })
  })
  it('3 Months covers this and the two previous calendar months', () => {
    assert.deepEqual(getPresetRange('last_3m', today), { from: '2026-10-01', to: '2026-12-31' })
  })
  it('This Year and All Time', () => {
    assert.deepEqual(getPresetRange('this_year', today), { from: '2026-01-01', to: '2026-12-31' })
    assert.equal(getPresetRange('all_time', today).to, today)
  })
  it('every day of December gives the same This Month, and month presets always start on the 1st', () => {
    for (let d = 1; d <= 31; d++) {
      const day = `2026-12-${String(d).padStart(2, '0')}`
      assert.deepEqual(getPresetRange('this_month', day), { from: '2026-12-01', to: '2026-12-31' }, day)
      assert.ok(getPresetRange('last_month', day).from.endsWith('-01'), day)
    }
  })
})

import { kigaliDateOfTimestamp } from '../src/utils/dates.js'

describe('Kigali date of a stored timestamp (void banner, "last updated")', () => {
  it('22:30 UTC on 18 Dec shows as the NEXT Kigali day, 2026-12-19', () => {
    assert.equal(kigaliDateOfTimestamp('2026-12-18T22:30:00.000Z'), '2026-12-19')
  })
  it('21:59 UTC on 18 Dec is still 2026-12-18 in Kigali', () => {
    assert.equal(kigaliDateOfTimestamp('2026-12-18T21:59:59.999Z'), '2026-12-18')
  })
  it('flips exactly at 22:00 UTC', () => {
    assert.equal(kigaliDateOfTimestamp('2026-12-18T22:00:00Z'), '2026-12-19')
  })
  it('accepts Date objects and ignores empty or junk values', () => {
    assert.equal(kigaliDateOfTimestamp(new Date('2026-12-31T23:00:00Z')), '2027-01-01')
    assert.equal(kigaliDateOfTimestamp(null), '')
    assert.equal(kigaliDateOfTimestamp('not a date'), '')
  })
  it('does not depend on the device timezone', () => {
    const original = process.env.TZ
    try {
      for (const tz of ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
        process.env.TZ = tz
        assert.equal(kigaliDateOfTimestamp('2026-12-18T22:30:00Z'), '2026-12-19', tz)
        assert.equal(kigaliDateOfTimestamp('2026-12-18T21:59:00Z'), '2026-12-18', tz)
      }
    } finally {
      if (original === undefined) delete process.env.TZ
      else process.env.TZ = original
    }
  })
})
