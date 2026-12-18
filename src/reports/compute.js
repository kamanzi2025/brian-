/**
 * REPORTING COMPUTE FUNCTIONS
 * ────────────────────────────────────────────────────────────────────────────
 * Every function queries Dexie directly — no pre-calculated totals.
 * These are designed to be called from useLiveQuery() so the UI re-derives
 * automatically when the underlying tables change (e.g. a new sale is posted).
 *
 * IMPORTANT: Guard every anyOf([]) call — Dexie v4 anyOf([]) returns 0 rows
 * (safe), but it's clearer to short-circuit explicitly.
 *
 * Dates are stored and compared as 'YYYY-MM-DD' strings.
 * Lexicographic ordering is identical to chronological order for this format,
 * so Dexie's .between() index scan works correctly.
 */

import { db } from '../db/db'
import { fixedExpensesForRange, localIsoDate } from './fixedExpenses'
import { loansForRange, loanActiveMonths, mergeRecurring, withoutLoanDuplicates } from './loans'
import { pickFixedConfig } from '../db/fixedConfig'
import { todayKigali, addDays, startOfWeek, daysBetween, monthLabel, formatCalendarDate } from '../utils/dates'
import { paymentMethodLabel } from '../utils/labels'

// ─── PROFIT & LOSS ────────────────────────────────────────────────────────────

/**
 * Overall P&L summary for a date range.
 * COGS uses cost_price recorded on each sale_item; falls back to the
 * product's current cost_price for records saved before that field was added.
 */
// Fixed monthly expenses are charged by fixedExpensesForRange() (see
// fixedExpenses.js for the rules). This loads what it needs from Dexie.
async function loadFixedExpenses({ from, to }) {
  const config = pickFixedConfig(await db.fixed_expense_config.toArray())
  const loans = await db.loans.toArray()
  // Every one-off expense's month + category, so a logged payment replaces the
  // fixed amount for that month even if it falls outside the report range.
  const allExpenses = await db.expenses.toArray()
  const firstSale = await db.sales.orderBy('date').first()
  const firstExpense = await db.expenses.orderBy('date').first()
  const dataStart = [firstSale?.date, firstExpense?.date].filter(Boolean).sort()[0] ?? null
  const today = localIsoDate()
  // Months where a loan from the Loans page applies: the loan is charged from
  // there, so the fixed "Bank Loan" amount and one-off "Bank Loan" expenses
  // for those months are left out (see reports/loans.js).
  const loanMonths = loanActiveMonths(loans, today)
  const fixed = fixedExpensesForRange({
    config,
    from,
    to,
    expenses: allExpenses.filter((e) => e.date),
    dataStart,
    today,
    loanMonths,
  })
  const merged = mergeRecurring(fixed, loansForRange({ loans, from, to, today }))
  return { ...merged, loanMonths }
}

export async function computePL({ from, to }) {
  const sales = await db.sales
    .where('date').between(from, to, true, true)
    .filter((s) => !s.voided && s.status !== 'cancelled')
    .toArray()

  // Revenue excludes VAT — VAT collected is a tax liability, not income.
  const revenue = sales.reduce((s, r) => s + (r.subtotal ?? ((r.total ?? 0) - (r.vat_amount ?? 0))), 0)
  const vatCollected = sales.reduce((s, r) => s + (r.vat_amount ?? 0), 0)

  let cogs = 0
  if (sales.length > 0) {
    const saleIds = sales.map((s) => s.id)
    const items = await db.sale_items.where('sale_id').anyOf(saleIds).toArray()

    const productIds = [...new Set(items.map((i) => i.product_id).filter(Boolean))]
    const products =
      productIds.length > 0
        ? await db.products.where('id').anyOf(productIds).toArray()
        : []
    const pMap = new Map(products.map((p) => [p.id, p]))

    cogs = items.reduce((s, i) => {
      const cost = (i.cost_price && i.cost_price > 0)
        ? i.cost_price
        : (pMap.get(i.product_id)?.cost_price ?? 0)
      return s + i.quantity * cost
    }, 0)
  }

  // Fixed monthly expenses + loans: once per applicable month, never in the future
  const fixed = await loadFixedExpenses({ from, to })

  const expenses = withoutLoanDuplicates(
    await db.expenses.where('date').between(from, to, true, true).toArray(),
    fixed.loanMonths
  )

  const variableExpenses = expenses.reduce((s, e) => s + (e.amount ?? 0), 0)

  const expenseByCategory = expenses.reduce((acc, e) => {
    const cat = e.category || 'Other'
    acc[cat] = (acc[cat] || 0) + (e.amount ?? 0)
    return acc
  }, {})

  const fixedExpenses = fixed.total
  for (const [cat, amount] of Object.entries(fixed.byCategory)) {
    expenseByCategory[cat] = (expenseByCategory[cat] ?? 0) + amount
  }

  const totalExpenses = variableExpenses + fixedExpenses
  const grossProfit = revenue - cogs
  const netProfit = grossProfit - totalExpenses

  return {
    revenue,
    vatCollected,
    cogs,
    grossProfit,
    grossMargin: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
    expenses: totalExpenses,
    variableExpenses,
    fixedExpenses,
    expenseByCategory,
    netProfit,
    netMargin: revenue > 0 ? (netProfit / revenue) * 100 : 0,
    saleCount: sales.length,
  }
}

/**
 * Per-month breakdown for the trend chart.
 * Fetches all data once then partitions in memory to avoid N×3 DB round trips.
 */
export async function computePLMonthly({ from, to }) {
  const allSales = await db.sales
    .where('date').between(from, to, true, true)
    .filter((s) => !s.voided && s.status !== 'cancelled')
    .toArray()

  const saleMap = new Map(allSales.map((s) => [s.id, s]))

  const allItems =
    allSales.length > 0
      ? await db.sale_items.where('sale_id').anyOf(allSales.map((s) => s.id)).toArray()
      : []

  const productIds = [...new Set(allItems.map((i) => i.product_id).filter(Boolean))]
  const products =
    productIds.length > 0
      ? await db.products.where('id').anyOf(productIds).toArray()
      : []
  const pMap = new Map(products.map((p) => [p.id, p]))

  const fixed = await loadFixedExpenses({ from, to })

  const allExpenses = withoutLoanDuplicates(
    await db.expenses.where('date').between(from, to, true, true).toArray(),
    fixed.loanMonths
  )

  // Aggregate into YYYY-MM buckets
  const months = {}
  const ensure = (key) => {
    if (!months[key]) months[key] = { revenue: 0, cogs: 0, expenses: 0 }
  }

  for (const sale of allSales) {
    const k = sale.date.slice(0, 7)
    ensure(k)
    months[k].revenue += sale.subtotal ?? ((sale.total ?? 0) - (sale.vat_amount ?? 0))
  }
  for (const item of allItems) {
    const sale = saleMap.get(item.sale_id)
    if (!sale) continue
    const k = sale.date.slice(0, 7)
    ensure(k)
    const cost = (item.cost_price && item.cost_price > 0)
      ? item.cost_price
      : (pMap.get(item.product_id)?.cost_price ?? 0)
    months[k].cogs += item.quantity * cost
  }
  for (const e of allExpenses) {
    const k = e.date.slice(0, 7)
    ensure(k)
    months[k].expenses += e.amount ?? 0
  }
  // Months with fixed costs but no sales still appear (as losses)
  for (const k of Object.keys(fixed.byMonth)) ensure(k)

  return Object.entries(months)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, d]) => {
      const fixedMonthly = fixed.byMonth[key] ?? 0
      const totalExpenses = d.expenses + fixedMonthly
      return {
        key,
        label: monthLabel(key),
        revenue: d.revenue,
        cogs: d.cogs,
        variableExpenses: d.expenses,
        fixedExpenses: fixedMonthly,
        expenses: totalExpenses,
        grossProfit: d.revenue - d.cogs,
        netProfit: d.revenue - d.cogs - totalExpenses,
      }
    })
}

// ─── BALANCE SHEET ────────────────────────────────────────────────────────────

/**
 * Point-in-time snapshot. No date filter — always shows current state.
 *
 * Cash on Hand is estimated from recorded transactions:
 *   + Cash/card/mobile sales (collected at point of sale)
 *   + Payments direction='in' (credit collected from customers)
 *   − Payments direction='out' (paid to suppliers)
 *   − Expenses (cash outflows)
 *   − Purchases marked 'paid' (cash used to buy stock)
 *
 * Note: physical cash not entered into the system won't appear here.
 */
export async function computeBalanceSheet() {
  const [allSales, allPayments, allExpenses, allPurchases, allProducts, allCustomers, allSuppliers] =
    await Promise.all([
      db.sales.filter((s) => !s.voided && s.status !== 'cancelled').toArray(),
      db.payments.filter((p) => !p.deleted).toArray(),
      db.expenses.toArray(),
      db.purchases.toArray(),
      db.products.toArray(),
      db.customers.toArray(),
      db.suppliers.toArray(),
    ])

  const cashSales = allSales
    .filter((s) => ['cash', 'mobile_money'].includes(s.payment_method))
    .reduce((s, r) => s + (r.total ?? 0), 0)

  const paymentsIn = allPayments
    .filter((p) => p.direction === 'in')
    .reduce((s, p) => s + (p.amount ?? 0), 0)

  const paymentsOut = allPayments
    .filter((p) => p.direction === 'out')
    .reduce((s, p) => s + (p.amount ?? 0), 0)

  const totalExpenses = allExpenses.reduce((s, e) => s + (e.amount ?? 0), 0)

  const paidPurchases = allPurchases
    .filter((p) => p.payment_status === 'paid')
    .reduce((s, p) => s + (p.total ?? 0), 0)

  const cashOnHand = cashSales + paymentsIn - paymentsOut - totalExpenses - paidPurchases

  const inventoryValue = allProducts.reduce(
    (s, p) => s + ((p.qty_warehouse ?? 0) + (p.qty_store ?? 0)) * (p.wholesale_price ?? p.cost_price ?? 0),
    0
  )

  // A negative balance_owed is customer credit (overpayment) — money the shop
  // owes back, so it's a liability rather than negative receivables.
  const accountsReceivable = allCustomers.reduce((s, c) => s + Math.max(0, c.balance_owed ?? 0), 0)
  const customerCredit = allCustomers.reduce((s, c) => s + Math.max(0, -(c.balance_owed ?? 0)), 0)

  const totalAssets = cashOnHand + inventoryValue + accountsReceivable
  const accountsPayable = allSuppliers.reduce((s, sup) => s + (sup.balance_owed ?? 0), 0)
  const totalLiabilities = accountsPayable + customerCredit
  const equity = totalAssets - totalLiabilities

  return {
    assets: { cashOnHand, inventoryValue, accountsReceivable, total: totalAssets },
    liabilities: { accountsPayable, customerCredit, total: totalLiabilities },
    equity,
  }
}

// ─── CASH FLOW ────────────────────────────────────────────────────────────────

export async function computeCashFlow({ from, to }) {
  const [sales, payments, expenses] = await Promise.all([
    db.sales
      .where('date').between(from, to, true, true)
      .filter((s) => !s.voided && s.status !== 'cancelled')
      .toArray(),
    db.payments.where('date').between(from, to, true, true).filter((p) => !p.deleted).toArray(),
    db.expenses.where('date').between(from, to, true, true).toArray(),
  ])

  // Cash-method sales = immediate cash in
  const rows = [
    ...sales
      .filter((s) => s.payment_method !== 'credit')
      .map((s) => ({
        date: s.date,
        direction: 'in',
        amount: s.total ?? 0,
        label: `Sale · ${paymentMethodLabel(s.payment_method)}`,
      })),
    ...payments.map((p) => ({
      date: p.date,
      direction: p.direction,
      amount: p.amount ?? 0,
      label: p.direction === 'in' ? `Credit collected · ${paymentMethodLabel(p.method)}` : `Paid to supplier · ${paymentMethodLabel(p.method)}`,
    })),
    ...expenses.map((e) => ({
      date: e.date,
      direction: 'out',
      amount: e.amount ?? 0,
      label: `Expense · ${e.category || 'Other'}`,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date))

  const totalIn = rows.filter((r) => r.direction === 'in').reduce((s, r) => s + r.amount, 0)
  const totalOut = rows.filter((r) => r.direction === 'out').reduce((s, r) => s + r.amount, 0)

  // Group by week for the bar chart
  const weekMap = {}
  for (const row of rows) {
    const wk = weekStart(row.date)
    if (!weekMap[wk]) weekMap[wk] = { in: 0, out: 0 }
    weekMap[wk][row.direction] += row.amount
  }

  const weeklyData = Object.entries(weekMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([wk, d]) => ({
      label: formatCalendarDate(wk, { month: 'short', day: 'numeric' }),
      in: d.in,
      out: d.out,
    }))

  return { rows, weeklyData, totalIn, totalOut, netFlow: totalIn - totalOut }
}

function weekStart(dateStr) {
  return startOfWeek(dateStr) // Monday
}

// ─── INVENTORY ────────────────────────────────────────────────────────────────

export async function computeInventory() {
  const [products, allItems, recentSales] = await Promise.all([
    db.products.orderBy('name').toArray(),
    db.sale_items.toArray(),
    db.sales
      .where('date').aboveOrEqual(nDaysAgo(60))
      .filter((s) => s.status !== 'cancelled')
      .toArray(),
  ])

  const recentSaleIds = new Set(recentSales.map((s) => s.id))
  const recentProductIds = new Set(
    allItems.filter((i) => recentSaleIds.has(i.sale_id)).map((i) => i.product_id)
  )

  // Last sale date per product (for display)
  // Build a map: product_id → [sale dates]
  // We need all sales for this, which is potentially a lot.
  // For a small shop (< 10k items), loading all is fine.
  const allSales = await db.sales.toArray()
  const saleDateById = new Map(allSales.map((s) => [s.id, s.date]))

  const lastSoldMap = {}
  for (const item of allItems) {
    const date = saleDateById.get(item.sale_id)
    if (!date) continue
    if (!lastSoldMap[item.product_id] || date > lastSoldMap[item.product_id]) {
      lastSoldMap[item.product_id] = date
    }
  }

  const rows = products.map((p) => {
    const cost = p.cost_price ?? 0
    const retail = p.selling_price ?? 0
    const wholesale = p.wholesale_price ?? 0
    const qtyStore = p.qty_store ?? 0
    const qtyWarehouse = p.qty_warehouse ?? 0
    const qtyTotal = qtyStore + qtyWarehouse
    return {
      ...p,
      qty_total: qtyTotal,
      storeValue: qtyStore * cost,
      warehouseValue: qtyWarehouse * cost,
      stockValue: qtyTotal * cost,
      retailValue: qtyTotal * retail,
      wholesaleValue: qtyTotal * wholesale,
      lastSoldDate: lastSoldMap[p.id] ?? null,
      isSlowMover: !recentProductIds.has(p.id),
      isOutOfStock: qtyTotal === 0,
      isLowStock:
        (p.reorder_level ?? 0) > 0 && qtyTotal <= (p.reorder_level ?? 0),
    }
  })

  return {
    rows,
    totalValue: rows.reduce((s, p) => s + p.stockValue, 0),
    totalRetailValue: rows.reduce((s, p) => s + p.retailValue, 0),
    totalWholesaleValue: rows.reduce((s, p) => s + p.wholesaleValue, 0),
    totalStoreValue: rows.reduce((s, p) => s + p.storeValue, 0),
    totalWarehouseValue: rows.reduce((s, p) => s + p.warehouseValue, 0),
    totalProducts: products.length,
    slowMovers: rows.filter((p) => p.isSlowMover && !p.isOutOfStock).length,
    outOfStock: rows.filter((p) => p.isOutOfStock).length,
    lowStock: rows.filter((p) => p.isLowStock && !p.isOutOfStock).length,
  }
}

// ─── AR AGING ─────────────────────────────────────────────────────────────────

/**
 * Ages each customer's outstanding balance by their oldest unpaid credit sale.
 * Buckets: 0–30, 31–60, 61–90, 90+ days.
 */
export async function computeARAging() {
  const customers = await db.customers.filter((c) => (c.balance_owed ?? 0) > 0).toArray()
  if (customers.length === 0) return { rows: [], buckets: emptyBuckets(), total: 0 }

  const customerIds = customers.map((c) => c.id)
  const creditSales = await db.sales
    .where('customer_id').anyOf(customerIds)
    .filter((s) => s.payment_method === 'credit' && s.status !== 'cancelled')
    .toArray()

  creditSales.sort((a, b) => a.date.localeCompare(b.date))

  // Oldest unpaid credit sale date per customer
  const oldestByCustomer = {}
  for (const s of creditSales) {
    if (!oldestByCustomer[s.customer_id]) oldestByCustomer[s.customer_id] = s.date
  }

  const today = todayKigali()
  const rows = customers
    .map((c) => {
      const oldest = oldestByCustomer[c.id]
      const days = oldest ? daysBetween(oldest, today) : 999
      return { ...c, oldestSaleDate: oldest ?? null, daysOutstanding: days, bucket: bucket(days) }
    })
    .sort((a, b) => b.daysOutstanding - a.daysOutstanding)

  return {
    rows,
    buckets: aggregateBuckets(rows, 'balance_owed'),
    total: customers.reduce((s, c) => s + (c.balance_owed ?? 0), 0),
  }
}

// ─── AP AGING ─────────────────────────────────────────────────────────────────

export async function computeAPAging() {
  const suppliers = await db.suppliers.filter((s) => (s.balance_owed ?? 0) > 0).toArray()
  if (suppliers.length === 0) return { rows: [], buckets: emptyBuckets(), total: 0 }

  const supplierIds = suppliers.map((s) => s.id)
  const unpaidPurchases = await db.purchases
    .where('supplier_id').anyOf(supplierIds)
    .filter((p) => p.payment_status === 'unpaid')
    .toArray()

  unpaidPurchases.sort((a, b) => a.date.localeCompare(b.date))

  const oldestBySupplier = {}
  for (const p of unpaidPurchases) {
    if (!oldestBySupplier[p.supplier_id]) oldestBySupplier[p.supplier_id] = p.date
  }

  const today = todayKigali()
  const rows = suppliers
    .map((s) => {
      const oldest = oldestBySupplier[s.id]
      const days = oldest ? daysBetween(oldest, today) : 999
      return {
        ...s,
        oldestPurchaseDate: oldest ?? null,
        daysOutstanding: days,
        bucket: bucket(days),
      }
    })
    .sort((a, b) => b.daysOutstanding - a.daysOutstanding)

  return {
    rows,
    buckets: aggregateBuckets(rows, 'balance_owed'),
    total: suppliers.reduce((s, sup) => s + (sup.balance_owed ?? 0), 0),
  }
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

function nDaysAgo(n) {
  return addDays(todayKigali(), -n)
}

export function bucket(days) {
  if (days <= 30) return '0-30'
  if (days <= 60) return '31-60'
  if (days <= 90) return '61-90'
  return '90+'
}

export const AGING_BUCKETS = ['0-30', '31-60', '61-90', '90+']

export const BUCKET_COLORS = {
  '0-30': { bg: 'bg-green-100', text: 'text-green-800', bar: '#22c55e' },
  '31-60': { bg: 'bg-yellow-100', text: 'text-yellow-800', bar: '#eab308' },
  '61-90': { bg: 'bg-orange-100', text: 'text-orange-800', bar: '#f97316' },
  '90+': { bg: 'bg-red-100', text: 'text-red-800', bar: '#ef4444' },
}

function emptyBuckets() {
  return { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 }
}

function aggregateBuckets(rows, amountField) {
  return rows.reduce((acc, r) => {
    acc[r.bucket] = (acc[r.bucket] || 0) + (r[amountField] ?? 0)
    return acc
  }, emptyBuckets())
}

// ─── SALES BY PRODUCT ─────────────────────────────────────────────────────────

export async function computeSalesByProduct({ from, to }) {
  const sales = await db.sales
    .where('date').between(from, to, true, true)
    .filter((s) => !s.voided && s.status !== 'cancelled')
    .toArray()

  if (sales.length === 0) return { rows: [], totalRevenue: 0, totalCogs: 0, totalProfit: 0 }

  const saleIds = sales.map((s) => s.id)
  const items = await db.sale_items.where('sale_id').anyOf(saleIds).toArray()

  const productIds = [...new Set(items.map((i) => i.product_id).filter(Boolean))]
  const products =
    productIds.length > 0
      ? await db.products.where('id').anyOf(productIds).toArray()
      : []
  const pMap = new Map(products.map((p) => [p.id, p]))

  // Aggregate per product
  const productData = {}
  for (const item of items) {
    const pid = item.product_id
    if (!pid) continue
    if (!productData[pid]) {
      productData[pid] = { qty_sold: 0, revenue: 0, cogs: 0 }
    }
    const cost = (item.cost_price && item.cost_price > 0)
      ? item.cost_price
      : (pMap.get(pid)?.cost_price ?? 0)
    productData[pid].qty_sold += item.quantity
    productData[pid].revenue += item.quantity * (item.unit_price ?? 0)
    productData[pid].cogs += item.quantity * cost
  }

  const rows = Object.entries(productData)
    .map(([pid, d]) => {
      const product = pMap.get(pid)
      const gross_profit = d.revenue - d.cogs
      return {
        product_id: pid,
        name: product?.name ?? pid,
        sku: product?.sku ?? null,
        category: product?.category ?? null,
        qty_sold: d.qty_sold,
        revenue: d.revenue,
        cogs: d.cogs,
        gross_profit,
        margin: d.revenue > 0 ? (gross_profit / d.revenue) * 100 : null,
      }
    })
    .sort((a, b) => b.revenue - a.revenue)

  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0)
  const totalCogs = rows.reduce((s, r) => s + r.cogs, 0)
  const totalProfit = totalRevenue - totalCogs

  return { rows, totalRevenue, totalCogs, totalProfit }
}

// ─── SALES BY CATEGORY ────────────────────────────────────────────────────────

export async function computeSalesByCategory({ from, to }) {
  const { rows: productRows, totalRevenue, totalProfit } = await computeSalesByProduct({ from, to })

  // Group product rows into categories
  const categoryData = {}
  for (const row of productRows) {
    const cat = row.category || 'Uncategorised'
    if (!categoryData[cat]) {
      categoryData[cat] = { revenue: 0, cogs: 0, qty_sold: 0, product_count: 0 }
    }
    categoryData[cat].revenue += row.revenue
    categoryData[cat].cogs += row.cogs
    categoryData[cat].qty_sold += row.qty_sold
    categoryData[cat].product_count += 1
  }

  const rows = Object.entries(categoryData)
    .map(([category, d]) => ({
      category,
      revenue: d.revenue,
      cogs: d.cogs,
      gross_profit: d.revenue - d.cogs,
      qty_sold: d.qty_sold,
      product_count: d.product_count,
    }))
    .sort((a, b) => b.revenue - a.revenue)

  return { rows, totalRevenue, totalProfit }
}
