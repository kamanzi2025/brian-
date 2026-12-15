// ─── Date range presets for the reports date picker ──────────────────────────
// All ranges are Kigali calendar dates built from plain date strings (see
// utils/dates.js) — no Date-at-local-midnight + toISOString(), which shifted
// every range one day early.

import { todayKigali, startOfMonth, endOfMonth, formatCalendarDate, daysBetween as daysBetweenDates } from '../utils/dates'

export const PRESETS = [
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'last_3m', label: '3 Months' },
  { key: 'this_year', label: 'This Year' },
  { key: 'all_time', label: 'All Time' },
  { key: 'custom', label: 'Custom' },
]

export function getPresetRange(preset, today = todayKigali()) {
  switch (preset) {
    case 'this_month':
      return { from: startOfMonth(today), to: endOfMonth(today) }
    case 'last_month':
      return { from: startOfMonth(today, -1), to: endOfMonth(today, -1) }
    case 'last_3m':
      return { from: startOfMonth(today, -2), to: endOfMonth(today) }
    case 'this_year':
      return { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` }
    case 'all_time':
      // Up to today. Fixed monthly expenses are additionally clamped to the
      // earliest real sale/expense (see reports/fixedExpenses.js).
      return { from: '2000-01-01', to: today }
    default:
      return { from: startOfMonth(today), to: endOfMonth(today) }
  }
}

// Format a YYYY-MM-DD string for display
export function displayDate(iso) {
  return formatCalendarDate(iso)
}

// Days between two ISO date strings
export function daysBetween(fromIso, toIso = todayKigali()) {
  return daysBetweenDates(fromIso, toIso)
}
