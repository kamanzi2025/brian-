// Global search over the LOCAL database (Dexie). Works offline.
// Everything is filtered in memory: no new index, no Dexie version bump, no writes.

import { db } from '../db/db'
import { fmt } from './format'

export const MIN_QUERY_LENGTH = 2

// The invoice number is not stored: it is the first 8 characters of the sale id,
// upper-cased (same rule as InvoicePrint).
export const invoiceNumber = (sale) => String(sale?.id ?? '').slice(0, 8).toUpperCase()

// App pages that can be found by name. Same names as the More menu / bottom nav.
export const SEARCH_PAGES = [
  { name: 'Home', path: '/', words: 'dashboard' },
  { name: 'Stock / Products', path: '/products', words: 'inventory stock products parts' },
  { name: 'New Sale', path: '/sales/new', words: 'sell invoice' },
  { name: 'New Purchase', path: '/purchases/new', words: 'buy supplier order' },
  { name: 'More', path: '/more', words: 'menu settings' },
  { name: 'Add Expense', path: '/expenses/new', words: 'record rent salaries utilities' },
  { name: 'Record Payment', path: '/payments/new', words: 'log customer supplier' },
  { name: 'Sales History', path: '/sales', words: 'invoices browse' },
  { name: 'Purchase History', path: '/purchases', words: 'purchases supplier' },
  { name: 'Expense History', path: '/expenses', words: 'expenses categories' },
  { name: 'Payment History', path: '/payments', words: 'payments incoming outgoing' },
  { name: 'Quotations', path: '/quotations', words: 'quotes quote' },
  { name: 'Returns', path: '/returns', words: 'refund restock' },
  { name: 'Stock Transfer', path: '/stock/transfer', words: 'move store warehouse' },
  { name: 'Financial Reports', path: '/reports', words: 'reports profit loss balance sheet cash flow inventory aging' },
  { name: 'Customers', path: '/customers', words: 'accounts credit' },
  { name: 'Suppliers', path: '/suppliers', words: 'balances' },
  { name: 'Fixed Monthly Expenses', path: '/fixed-expenses', words: 'recurring rent salaries utilities' },
  { name: 'Loans', path: '/loans', words: 'loan monthly' },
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

export function searchPages(query) {
  const tokens = tokenize(query)
  if (tokens.length === 0) return []
  return SEARCH_PAGES.filter((p) => matchesAll(tokens, low(`${p.name} ${p.words}`))).map((p) => ({
    id: p.path,
    title: p.name,
    to: p.path,
  }))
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
  { key: 'sales', label: 'Invoices / Sales' },
  { key: 'products', label: 'Products' },
  { key: 'customers', label: 'Customers' },
  { key: 'suppliers', label: 'Suppliers' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'pages', label: 'Pages' },
]
