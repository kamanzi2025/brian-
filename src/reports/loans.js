/**
 * LOANS — monthly cost of each loan for reports. Pure functions, no DB access.
 *
 * Rules (same as fixed monthly expenses, so the two always agree):
 *  - A loan costs its monthly amount ONCE for every calendar month from its
 *    start month to its end month, inclusive. No end date = still running.
 *  - Never charged for a month after today's month, and never before it starts.
 *  - A month is charged if the report range touches it at all.
 *  - Soft-deleted loans and zero amounts are ignored.
 *
 * Loans are the ONLY place loans should be tracked. To stop the same loan
 * being counted twice, reports skip the Fixed Expenses "Bank Loan" amount and
 * one-off "Bank Loan" expenses in any month where a loan applies
 * (see loanActiveMonths and its use in compute.js).
 */

import { monthKeys } from './fixedExpenses'

export const LOAN_LABEL_PREFIX = 'Loan: '

const minStr = (...xs) => xs.filter(Boolean).sort()[0]

const isLive = (l) => l && !l.deleted && +l.monthly_amount > 0 && l.start_date

// Months this loan applies to (independent of any report range), up to today.
function loanMonths(loan, today) {
  const end = minStr(loan.end_date, today)
  if (loan.start_date.slice(0, 7) > end.slice(0, 7)) return []
  return monthKeys(loan.start_date, end)
}

/** Set of 'YYYY-MM' in which at least one live loan applies (up to today). */
export function loanActiveMonths(loans = [], today) {
  const set = new Set()
  for (const l of loans) {
    if (!isLive(l)) continue
    for (const m of loanMonths(l, today)) set.add(m)
  }
  return set
}

/**
 * @param loans   loan rows
 * @param from,to report range 'YYYY-MM-DD' (inclusive)
 * @param today   'YYYY-MM-DD' (Kigali)
 * @returns { total, byCategory: {'Loan: name': amt}, byMonth: {'YYYY-MM': amt} }
 */
export function loansForRange({ loans = [], from, to, today }) {
  const result = { total: 0, byCategory: {}, byMonth: {} }
  const rangeFirst = from.slice(0, 7)
  const rangeLast = minStr(to, today).slice(0, 7)

  for (const loan of loans) {
    if (!isLive(loan)) continue
    const amount = +loan.monthly_amount
    const label = `${LOAN_LABEL_PREFIX}${loan.name || 'Unnamed'}`
    for (const month of loanMonths(loan, today)) {
      if (month < rangeFirst || month > rangeLast) continue
      result.total += amount
      result.byCategory[label] = (result.byCategory[label] ?? 0) + amount
      result.byMonth[month] = (result.byMonth[month] ?? 0) + amount
    }
  }
  return result
}

/** Combine two {total, byCategory, byMonth} results. */
export function mergeRecurring(a, b) {
  const out = { total: a.total + b.total, byCategory: { ...a.byCategory }, byMonth: { ...a.byMonth } }
  for (const [k, v] of Object.entries(b.byCategory)) out.byCategory[k] = (out.byCategory[k] ?? 0) + v
  for (const [k, v] of Object.entries(b.byMonth)) out.byMonth[k] = (out.byMonth[k] ?? 0) + v
  return out
}

/** One-off expense categories that are really loan payments. */
export const LOAN_EXPENSE_CATEGORY = 'Bank Loan'

/**
 * Drops one-off "Bank Loan" expenses dated in a month where a loan applies —
 * that cost is already charged from the loan itself.
 */
export function withoutLoanDuplicates(expenses, activeMonths) {
  if (activeMonths.size === 0) return expenses
  return expenses.filter(
    (e) => !(e.category === LOAN_EXPENSE_CATEGORY && activeMonths.has((e.date ?? '').slice(0, 7)))
  )
}

/**
 * Read-only: things that look like a loan but live outside the Loans page, so
 * they can be moved there by hand. Used by the warning banners.
 * @returns [{ kind, label, amount, detail }]
 */
export function findLoanLikeItems({ config, expenses = [] }) {
  const items = []
  if (config && +config.bank_loan > 0) {
    items.push({
      kind: 'fixed',
      label: 'Fixed Expenses → Bank Loan',
      amount: +config.bank_loan,
      detail: 'monthly, set in Fixed Monthly Expenses',
    })
  }
  for (const e of expenses) {
    const text = `${e.category ?? ''} ${e.description ?? ''}`.toLowerCase()
    if (e.category === LOAN_EXPENSE_CATEGORY || /\bloan\b/.test(text)) {
      items.push({
        kind: 'expense',
        label: `Expense on ${e.date}: ${e.category ?? 'Other'}`,
        amount: +e.amount || 0,
        detail: e.description || '',
      })
    }
  }
  return items
}
