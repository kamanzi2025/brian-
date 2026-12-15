/**
 * FIXED (RECURRING) MONTHLY EXPENSES — single source of truth for reports.
 * Pure functions, no DB access, so the rules are easy to test.
 *
 * Rules:
 *  - Each configured amount is charged once per calendar month it applies to.
 *  - It applies from its start month (config.start_date, or the month of the
 *    earliest real sale/expense when unset) up to the current month, or the
 *    end month (config.end_date) if earlier. Never before it started, never
 *    in future months.
 *  - A month is charged if the report range touches it at all.
 *  - If a one-off expense with the same category was logged in that month
 *    (e.g. the actual "Bank Loan" payment), the logged amount is used and the
 *    fixed amount is skipped for that month, so it is never counted twice.
 */

export const FIXED_CATEGORIES = [
  { key: 'rent', label: 'Rent' },
  { key: 'salaries', label: 'Salaries' },
  { key: 'electricity', label: 'Electricity' },
  { key: 'water', label: 'Water' },
  { key: 'fuel', label: 'Fuel' },
  { key: 'bank_loan', label: 'Bank Loan' },
  { key: 'other_fixed', label: 'Other (Fixed)' },
]

// 'YYYY-MM-DD' in the device's local timezone (toISOString() would use UTC).
export function localIsoDate(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// Every 'YYYY-MM' from the month of `from` to the month of `to`, inclusive.
export function monthKeys(from, to) {
  const keys = []
  let y = +from.slice(0, 4)
  let m = +from.slice(5, 7)
  const endY = +to.slice(0, 4)
  const endM = +to.slice(5, 7)
  while (y < endY || (y === endY && m <= endM)) {
    keys.push(`${y}-${String(m).padStart(2, '0')}`)
    m += 1
    if (m > 12) { m = 1; y += 1 }
  }
  return keys
}

const minStr = (...xs) => xs.filter(Boolean).sort()[0]
const maxStr = (...xs) => xs.filter(Boolean).sort().at(-1)

/**
 * @param config      fixed_expense_config row (or undefined)
 * @param from, to    report range 'YYYY-MM-DD' (inclusive)
 * @param expenses    one-off expense rows inside [from, to]
 * @param dataStart   'YYYY-MM-DD' of the earliest sale/expense, or null
 * @param today       'YYYY-MM-DD' (local)
 * @returns { total, byCategory: {label: amt}, byMonth: {'YYYY-MM': amt} }
 */
export function fixedExpensesForRange({ config, from, to, expenses = [], dataStart, today }) {
  const result = { total: 0, byCategory: {}, byMonth: {} }
  if (!config) return result

  const start = config.start_date || dataStart
  if (!start) return result // no real data yet → nothing to charge
  const effFrom = maxStr(from, start)
  const effTo = minStr(to, today, config.end_date)
  if (effFrom > effTo) return result

  // Categories that already have a logged one-off expense, per month.
  const logged = new Set(expenses.map((e) => `${e.date.slice(0, 7)}|${e.category}`))

  for (const month of monthKeys(effFrom, effTo)) {
    for (const { key, label } of FIXED_CATEGORIES) {
      const amount = +(config[key] ?? 0)
      if (amount <= 0 || logged.has(`${month}|${label}`)) continue
      result.total += amount
      result.byCategory[label] = (result.byCategory[label] ?? 0) + amount
      result.byMonth[month] = (result.byMonth[month] ?? 0) + amount
    }
  }
  return result
}
