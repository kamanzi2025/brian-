/**
 * CALENDAR DATES — single source of truth.
 *
 * Business dates (sale / purchase / expense / payment dates, report ranges,
 * fixed-expense months) are plain 'YYYY-MM-DD' strings in the shop's own
 * timezone, Africa/Kigali (UTC+2, no daylight saving) — whatever timezone
 * the device is set to.
 *
 * All arithmetic below works on the date string itself (via UTC fields of a
 * Date, which never shift), so nothing depends on the device's timezone.
 * Timestamps (created_at / updated_at) are NOT handled here and stay in UTC.
 */

export const SHOP_TIME_ZONE = 'Africa/Kigali'
const KIGALI_OFFSET_MS = 2 * 60 * 60 * 1000 // fallback only: UTC+2, no DST

let kigaliFormatter = null
try {
  // en-CA formats as YYYY-MM-DD
  kigaliFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: SHOP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
} catch {
  kigaliFormatter = null // very old browser without timezone data
}

const pad = (n) => String(n).padStart(2, '0')

/** The calendar date in Kigali at instant `now` (default: right now). */
export function kigaliDate(now = new Date()) {
  if (kigaliFormatter) return kigaliFormatter.format(now)
  return new Date(now.getTime() + KIGALI_OFFSET_MS).toISOString().slice(0, 10)
}

/**
 * The Kigali calendar date of a stored timestamp (ISO string or Date), for
 * DISPLAY only — the stored value stays UTC. '' if missing or not a date.
 */
export function kigaliDateOfTimestamp(ts) {
  if (!ts) return ''
  const d = ts instanceof Date ? ts : new Date(ts)
  return Number.isNaN(d.getTime()) ? '' : kigaliDate(d)
}

/** Today's date in Kigali, 'YYYY-MM-DD'. */
export const todayKigali = () => kigaliDate()

function parts(iso) {
  return { y: +iso.slice(0, 4), m: +iso.slice(5, 7), d: +iso.slice(8, 10) || 1 }
}

function fromUtc(ms) {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** 'YYYY-MM-DD' + n days (n may be negative). */
export function addDays(iso, n) {
  const { y, m, d } = parts(iso)
  return fromUtc(Date.UTC(y, m - 1, d + n))
}

/** Whole days from `from` to `to` (both 'YYYY-MM-DD'). */
export function daysBetween(from, to) {
  const a = parts(from)
  const b = parts(to)
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000)
}

/** First day of the month containing `iso`, shifted by `offset` months. */
export function startOfMonth(iso, offset = 0) {
  const { y, m } = parts(iso)
  return fromUtc(Date.UTC(y, m - 1 + offset, 1))
}

/** Last day of the month containing `iso`, shifted by `offset` months. */
export function endOfMonth(iso, offset = 0) {
  const { y, m } = parts(iso)
  return fromUtc(Date.UTC(y, m + offset, 0))
}

/** Monday of the week containing `iso`. */
export function startOfWeek(iso) {
  const { y, m, d } = parts(iso)
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sunday
  return addDays(iso, -((weekday + 6) % 7))
}

/** 'YYYY-MM' → last day 'YYYY-MM-DD'. */
export const lastDayOfMonth = (ym) => endOfMonth(`${ym}-01`)

/** Display a 'YYYY-MM-DD' (or 'YYYY-MM') date without any timezone shift. */
export function formatCalendarDate(iso, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!iso) return '—'
  const { y, m, d } = parts(iso)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
}

/** 'YYYY-MM' → chart label like "Dec 26". */
export const monthLabel = (ym) => formatCalendarDate(`${ym}-01`, { month: 'short', year: '2-digit' })
