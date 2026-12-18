// Global search over the LOCAL database (Dexie). Works offline.
// Everything is filtered in memory: no new index, no Dexie version bump, no writes.

import { db } from '../db/db'
import { fmt } from './format'
import { isProductActive } from './productInfo'
import { paymentMethodLabel } from './labels'

export const MIN_QUERY_LENGTH = 2

// The invoice number is not stored: it is the first 8 characters of the sale id,
// upper-cased (same rule as InvoicePrint).
export const invoiceNumber = (sale) => String(sale?.id ?? '').slice(0, 8).toUpperCase()

// App pages that can be found by name OR by what people call them.
// ONE list, easy to edit: add or remove words in `aliases` and the search follows.
// Order matters little: pages whose name/alias matches best are shown first.
export const SEARCH_PAGES = [
  { name: 'Home', path: '/', aliases: ['home', 'dashboard', 'overview', 'today'] },
  { name: 'Stock / Products', path: '/products', aliases: ['stock', 'inventory', 'parts', 'part', 'products', 'product', 'items', 'item', 'spare', 'import', 'csv', 'excel', 'upload', 'catalog'] },
  { name: 'New Sale', path: '/sales/new', aliases: ['new sale', 'sell', 'make sale', 'checkout', 'cart'] },
  { name: 'New Purchase', path: '/purchases/new', aliases: ['new purchase', 'buy', 'buying', 'order', 'restock'] },
  { name: 'More', path: '/more', aliases: ['menu', 'settings', 'backup', 'export', 'restore', 'import', 'upload'] },
  { name: 'Add Expense', path: '/expenses/new', aliases: ['new expense', 'add expense', 'record expense', 'spend'] },
  { name: 'Record Payment', path: '/payments/new', aliases: ['new payment', 'pay', 'paying', 'receive payment', 'collect'] },
  { name: 'Sales History', path: '/sales', aliases: ['sales', 'sale', 'invoice', 'invoices', 'receipt', 'receipts', 'sold', 'history', 'bills'] },
  { name: 'Purchase History', path: '/purchases', aliases: ['purchases', 'purchase', 'buy', 'bought', 'history', 'orders'] },
  { name: 'Expense History', path: '/expenses', aliases: ['expenses', 'expense', 'cost', 'costs', 'rent', 'salary', 'salaries', 'spending', 'history'] },
  { name: 'Payment History', path: '/payments', aliases: ['payments', 'payment', 'paid', 'received', 'history'] },
  { name: 'Quotations', path: '/quotations', aliases: ['quote', 'quotes', 'quotation', 'quotations', 'estimate', 'proforma'] },
  { name: 'Returns', path: '/returns', aliases: ['return', 'returns', 'refund', 'refunds', 'restock', 'exchange'] },
  { name: 'Stock Transfer', path: '/stock/transfer', aliases: ['transfer', 'move', 'warehouse', 'store'] },
  { name: 'Financial Reports', path: '/reports', aliases: ['report', 'reports', 'profit', 'loss', 'p&l', 'pl', 'cash flow', 'balance sheet', 'aging', 'financial', 'income'] },
  { name: 'Customers', path: '/customers', aliases: ['customer', 'customers', 'debt', 'debts', 'debtor', 'owe', 'owed', 'credit', 'receivables', 'clients'] },
  { name: 'Suppliers', path: '/suppliers', aliases: ['supplier', 'suppliers', 'vendor', 'vendors', 'payables'] },
  { name: 'Fixed Monthly Expenses', path: '/fixed-expenses', aliases: ['fixed', 'monthly', 'recurring', 'rent', 'salaries', 'salary', 'utilities', 'electricity', 'water'] },
  { name: 'Loans', path: '/loans', aliases: ['loan', 'loans', 'bank', 'borrow', 'lender', 'installment'] },
]

const low = (v) => (v == null ? '' : String(v).toLowerCase())

/** Split the typed text into lower-case words. Commas are dropped so "29,000" == "29000". */
export function tokenize(query) {
  return String(query ?? '')
    .toLowerCase()
    .replace(/^#/, '')
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/,/g, ''))
    .filter(Boolean)
}

// Digits typed like an amount (29000, 29,000, 29000.50) → number; otherwise null.
const asAmount = (token) => (/^\d+(\.\d+)?$/.test(token) ? Number(token) : null)

const amountMatches = (token, amount) => {
  const n = asAmount(token)
  if (n === null || amount == null) return false
  const a = Number(amount)
  return a === n || Math.round(a) === n
}

// Every typed word must match somewhere (AND), as partial text or as an exact amount.
function matchesAll(tokens, haystack, amounts = []) {
  return tokens.every((t) => haystack.includes(t) || amounts.some((a) => amountMatches(t, a)))
}

const live = (r) => r && !r.deleted

// Words a page can be found by: each word of its name plus each alias (aliases may be
// several words, e.g. "cash flow"). A typed word matches when it starts a word/alias,
// is contained in it, or an alias is contained in the typed word (receipts -> receipt).
const pageTerms = (p) => [...low(p.name).split(/[\s/]+/).filter(Boolean), ...p.aliases.map(low)]
const termScore = (t, term) => {
  if (term === t) return 3
  if (term.startsWith(t) || (term.length >= 4 && t.startsWith(term))) return 2
  if (term.includes(t)) return 1
  return 0
}

export function searchPages(query) {
  const tokens = tokenize(query)
  if (tokens.length === 0) return []
  return SEARCH_PAGES.map((p, i) => {
    const terms = pageTerms(p)
    const nameText = low(p.name)
    let score = 0
    for (const t of tokens) {
      const best = Math.max(0, ...terms.map((term) => termScore(t, term)), nameText.includes(t) ? 1 : 0)
      if (best === 0) return null // every typed word must match
      score += best
    }
    return { p, score, i }
  })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map(({ p }) => ({ id: p.path, title: p.name, to: p.path }))
}

/**
 * For the in-page search boxes on list screens. True when EVERY typed word is found in
 * `text` (case-insensitive, partial) or equals one of `amounts` (29000 == 29,000).
 * An empty query matches everything.
 */
export function matchesQuery(query, text, amounts = []) {
  const tokens = tokenize(query)
  if (tokens.length === 0) return true
  return matchesAll(tokens, low(text), amounts)
}

/**
 * Search everything. Returns the FULL result list per group (the screen shows the
 * first 5 and a "show all"). Under MIN_QUERY_LENGTH characters returns empty groups.
 */
export async function searchAll(query, { database = db } = {}) {
  const empty = { sales: [], products: [], customers: [], suppliers: [], expenses: [], pages: [] }
  const q = String(query ?? '').trim()
  if (q.length < MIN_QUERY_LENGTH) return empty
  const tokens = tokenize(q)
  if (tokens.length === 0) return empty

  const [sales, saleItems, products, customers, suppliers, expenses] = await Promise.all([
    database.sales.toArray(),
    database.sale_items.toArray(),
    database.products.toArray(),
    database.customers.toArray(),
    database.suppliers.toArray(),
    database.expenses.toArray(),
  ])

  const productById = new Map(products.map((p) => [p.id, p]))
  const customerById = new Map(customers.map((c) => [c.id, c]))
  const itemsBySale = new Map()
  for (const it of saleItems) {
    if (!itemsBySale.has(it.sale_id)) itemsBySale.set(it.sale_id, [])
    itemsBySale.get(it.sale_id).push(it)
  }

  // Invoices / sales. Voided sales stay (labelled); cancelled and deleted do not.
  const salesOut = sales
    .filter((s) => live(s) && s.status !== 'cancelled')
    .filter((s) => {
      const customerName = customerById.get(s.customer_id)?.name ?? 'Walk-in customer'
      const itemText = (itemsBySale.get(s.id) ?? [])
        .map((it) => {
          const p = productById.get(it.product_id)
          return p ? `${p.name} ${p.sku} ${p.oem_number} ${p.description}` : ''
        })
        .join(' ')
      const hay = low(`${invoiceNumber(s)} ${customerName} ${s.date} ${itemText}`)
      return matchesAll(tokens, hay, [s.total])
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .map((s) => ({
      id: s.id,
      title: `Invoice #${invoiceNumber(s)}`,
      subtitle: `${customerById.get(s.customer_id)?.name ?? 'Walk-in customer'} · ${s.date}`,
      right: fmt(s.total),
      voided: !!s.voided,
      to: `/sales/${s.id}`,
    }))

  const productsOut = products
    .filter(live)
    .filter(isProductActive) // removed (inactive) products are hidden; open them from Stock > Show inactive
    .filter((p) =>
      matchesAll(tokens, low(`${p.name} ${p.sku} ${p.oem_number} ${p.description} ${p.barcode} ${p.category} ${p.vehicle_makes} ${p.vehicle_models}`))
    )
    .map((p) => ({
      id: p.id,
      title: p.name,
      subtitle: [p.sku, p.oem_number, p.category].filter(Boolean).join(' · '),
      right: fmt(p.selling_price),
      to: `/products/${p.id}/edit`,
    }))

  // Customers/suppliers: name and phone. (No detail page for customers: opens the list.)
  const people = (rows, toFn) =>
    rows
      .filter(live)
      .filter((r) => matchesAll(tokens, low(`${r.name} ${r.phone}`)))
      .map((r) => ({ id: r.id, title: r.name, subtitle: r.phone ?? '', to: toFn(r) }))

  const expensesOut = expenses
    .filter(live)
    .filter((e) => matchesAll(tokens, low(`${e.category} ${e.description} ${e.note}`), [e.amount]))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .map((e) => ({
      id: e.id,
      title: e.description || e.category || 'Expense',
      subtitle: [e.category, e.date].filter(Boolean).join(' · '),
      right: fmt(e.amount),
      to: '/expenses',
    }))

  return {
    sales: salesOut,
    products: productsOut,
    customers: people(customers, () => '/customers'),
    suppliers: people(suppliers, (s) => `/suppliers/${s.id}`),
    expenses: expensesOut,
    pages: searchPages(q),
  }
}

export const GROUPS = [
  { key: 'pages', label: 'Pages' },
  { key: 'sales', label: 'Invoices / Sales' },
  { key: 'products', label: 'Products' },
  { key: 'customers', label: 'Customers' },
  { key: 'suppliers', label: 'Suppliers' },
  { key: 'expenses', label: 'Expenses' },
]

// ── Row matchers for the in-page list search boxes ────────────────────────────
const j = (...parts) => parts.filter((v) => v != null && v !== false).join(' ')
// Each returns true when the row matches the typed text (see matchesQuery).

// Does `token` start a word of `text`? A word starts at the beginning or right after any
// character that is not a letter or digit (space, hyphen, underscore, slash...), so
// "1001" finds "BP-1001" and "bp-1001" works, but "one" does NOT match inside "money".
export function startsAWord(text, token) {
  let from = 0
  for (;;) {
    const i = text.indexOf(token, from)
    if (i === -1) return false
    if (i === 0 || !/[a-z0-9]/.test(text[i - 1])) return true
    from = i + 1
  }
}

// Sales list search: invoice number and date match anywhere (typed as partial digits),
// text fields (customer, payment method, items, part numbers) match from the start of a
// word, amounts match as numbers. Every typed word must match (AND).
export function saleMatches(query, sale, customerName, itemText = '') {
  const tokens = tokenize(query)
  if (tokens.length === 0) return true
  const exact = low(j(invoiceNumber(sale), sale.date))
  const words = low(j(customerName, paymentMethodLabel(sale.payment_method), sale.payment_method, itemText))
  return tokens.every(
    (t) => exact.includes(t) || startsAWord(words, t) || amountMatches(t, sale.total)
  )
}

export const personMatches = (query, p) =>
  matchesQuery(query, j(p.name, p.phone, p.email, p.address, p.payment_terms), [p.balance_owed, p.credit_limit])

export const expenseMatches = (query, e) =>
  matchesQuery(query, j(e.category, e.description, e.note, e.date), [e.amount])

export const purchaseMatches = (query, p, supplierName) =>
  matchesQuery(query, j(supplierName, p.date, p.payment_status, String(p.id ?? '').slice(0, 8)), [p.total])

export const quotationMatches = (query, q, customerName) =>
  matchesQuery(query, j(customerName, q.date, q.expiry_date, q.status, String(q.id ?? '').slice(0, 8)), [q.total])

export const returnMatches = (query, r) =>
  matchesQuery(
    query,
    j(r.reason, r.date, r.original_sale_id && String(r.original_sale_id).slice(0, 8)),
    [r.total]
  )

export const paymentMatches = (query, p) =>
  matchesQuery(query, j(p.note, p.method, p.date, p.direction === 'in' ? 'received in' : 'paid out'), [p.amount])

export const loanMatches = (query, l) =>
  matchesQuery(query, j(l.name, l.lender, l.note), [l.monthly_amount])
