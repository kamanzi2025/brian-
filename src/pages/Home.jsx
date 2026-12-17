import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { useAuth } from '../hooks/useAuth'
import { Layout } from '../components/Layout'
import { useLastSyncError } from '../sync/useSyncStatus'
import { countUnsynced } from '../sync/unsynced'
import { fmt, today } from '../utils/format'
import { StatCard } from '../components/StatCard'
import { useCountUp } from '../hooks/useCountUp'
import {
  TrendingUp, TrendingDown, Percent, HandCoins, Store, Warehouse,
  ShoppingCart, FileText, Truck, Receipt, Package, Users, ReceiptText, AlertTriangle,
} from 'lucide-react'

// Same revenue formula as today's figure, used only for the change indicator.
const revenueOf = (rows) =>
  rows.reduce((s, r) => s + (r.subtotal ?? ((r.total ?? 0) - (r.vat_amount ?? 0))), 0)

function HeroRevenue({ value, previous }) {
  const loading = value === undefined
  const shown = useCountUp(value ?? 0)
  const change = !loading && previous > 0 ? ((value - previous) / previous) * 100 : null
  return (
    <div className="glass-hero fade-in p-5 sm:p-6">
      <p className="text-sm font-medium text-white/85">Today's Sales</p>
      <p className="text-3xl sm:text-4xl font-bold tabular-nums mt-1 break-all">{loading ? '…' : fmt(shown)}</p>
      <div className="flex items-center gap-2 mt-2 text-sm text-white/90">
        {change != null ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 font-semibold">
            {change >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            {change >= 0 ? '+' : '−'}{Math.abs(change).toFixed(1)}%
          </span>
        ) : null}
        <span>vs yesterday ({fmt(previous ?? 0)}) · excl. VAT</span>
      </div>
    </div>
  )
}
import { addDays } from '../utils/dates'

export function Home() {
  const navigate = useNavigate()
  const { signOut } = useAuth()

  const todayStr = today()
  const syncError = useLastSyncError()

  // Today's revenue (non-voided sales today)
  const todayRevenue = useLiveQuery(
    () =>
      db.sales
        .where('date')
        .equals(todayStr)
        .filter((s) => !s.voided && s.status !== 'cancelled')
        .toArray()
        .then((rows) => rows.reduce((s, r) => s + (r.subtotal ?? ((r.total ?? 0) - (r.vat_amount ?? 0))), 0)),
    [todayStr]
  )

  // Yesterday's revenue — display only, for the hero card's change indicator
  const yesterdayStr = addDays(todayStr, -1)
  const yesterdayRevenue = useLiveQuery(
    () =>
      db.sales
        .where('date')
        .equals(yesterdayStr)
        .filter((s) => !s.voided && s.status !== 'cancelled')
        .toArray()
        .then(revenueOf),
    [yesterdayStr]
  )

  // Gross margin % (last 30 days) — uses cost_price on sale_items with product fallback
  const grossMargin = useLiveQuery(async () => {
    const cutoff = addDays(todayStr, -29)
    const sales = await db.sales
      .where('date').aboveOrEqual(cutoff)
      .filter((s) => !s.voided && s.status !== 'cancelled')
      .toArray()
    if (sales.length === 0) return null
    const saleIds = sales.map((s) => s.id)
    const items = await db.sale_items.where('sale_id').anyOf(saleIds).toArray()
    const productIds = [...new Set(items.map((i) => i.product_id).filter(Boolean))]
    const products = productIds.length > 0
      ? await db.products.where('id').anyOf(productIds).toArray()
      : []
    const pMap = new Map(products.map((p) => [p.id, p]))
    let revenue = 0
    let cogs = 0
    for (const item of items) {
      revenue += item.quantity * (item.unit_price ?? 0)
      const cost = (item.cost_price && item.cost_price > 0)
        ? item.cost_price
        : (pMap.get(item.product_id)?.cost_price ?? 0)
      cogs += item.quantity * cost
    }
    return revenue > 0 ? ((revenue - cogs) / revenue) * 100 : null
  }, [todayStr])

  // Outstanding receivables
  const outstanding = useLiveQuery(
    () => db.customers.toArray().then((rows) => rows.reduce((s, c) => s + Math.max(0, c.balance_owed ?? 0), 0)),
    []
  )

  // Low-stock items sorted by urgency (most below reorder level first)
  const lowStockItems = useLiveQuery(
    () =>
      db.products
        .filter(
          (p) =>
            (p.reorder_level ?? 0) > 0 &&
            (p.qty_store ?? 0) + (p.qty_warehouse ?? 0) <= (p.reorder_level ?? 0)
        )
        .toArray()
        .then((rows) =>
          rows.sort(
            (a, b) =>
              (a.qty_store + a.qty_warehouse) / (a.reorder_level || 1) -
              (b.qty_store + b.qty_warehouse) / (b.reorder_level || 1)
          )
        ),
    []
  )

  const storeTotal = useLiveQuery(
    () => db.products.toArray().then((rows) => rows.reduce((s, p) => s + (p.qty_store ?? 0), 0)),
    []
  )
  const warehouseTotal = useLiveQuery(
    () => db.products.toArray().then((rows) => rows.reduce((s, p) => s + (p.qty_warehouse ?? 0), 0)),
    []
  )
  const productCount = useLiveQuery(() => db.products.count(), [])
  const customerCount = useLiveQuery(() => db.customers.count(), [])
  const saleCount = useLiveQuery(() => db.sales.count(), [])

  const unsyncedCount = useLiveQuery(countUnsynced, [])

  const signOutAction = (
    <button onClick={signOut} className="glass-btn px-3 py-1.5 text-sm">
      Sign out
    </button>
  )

  return (
    <Layout action={signOutAction}>
      <div className="space-y-5">
        {/* Search: tapping opens the full search page */}
        <button
          onClick={() => navigate('/search')}
          className="glass-input flex items-center gap-2 px-4 py-3 text-left text-gray-500 hover:bg-white"
        >
          <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="M21 21l-4.3-4.3" />
          </svg>
          <span className="truncate">Search invoices, parts, customers…</span>
        </button>

        {/* Unsynced warning */}
        {unsyncedCount > 0 && (
          <div className="glass-dense border-yellow-300! bg-yellow-50/90! px-4 py-3 text-sm text-yellow-900">
            <span className="font-semibold">{unsyncedCount}</span> change{unsyncedCount !== 1 ? 's' : ''} not yet synced — will upload when online.
            {syncError && (
              <p className="mt-1 text-xs text-red-700 break-words">Sync error: {syncError}</p>
            )}
          </div>
        )}

        {/* Hero: today's sales */}
        <HeroRevenue value={todayRevenue} previous={yesterdayRevenue ?? 0} />

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            label="Gross Margin"
            icon={Percent}
            value={grossMargin != null ? `${grossMargin.toFixed(1)}%` : '—'}
            sub="last 30 days"
          />
          <StatCard
            label="Receivables"
            icon={HandCoins}
            value={outstanding ?? 0}
            format={fmt}
            tone={(outstanding ?? 0) > 0 ? 'orange' : 'default'}
            sub="owed by customers"
            onClick={() => navigate('/reports')}
          />
          <StatCard
            label="Store Stock"
            icon={Store}
            value={storeTotal ?? 0}
            tone="blue"
            sub="units at store"
            onClick={() => navigate('/products')}
          />
          <StatCard
            label="Warehouse"
            icon={Warehouse}
            value={warehouseTotal ?? 0}
            tone="amber"
            sub="units in warehouse"
            onClick={() => navigate('/products')}
          />
        </div>

        {/* Low stock alert — sorted by urgency */}
        {(lowStockItems ?? []).length > 0 && (
          <button
            onClick={() => navigate('/products')}
            className="w-full glass-dense lift border-yellow-300! bg-yellow-50/90! px-4 py-3 text-left"
          >
            <p className="flex items-center gap-1.5 text-sm font-semibold text-yellow-900 mb-1">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {lowStockItems.length} product{lowStockItems.length !== 1 ? 's' : ''} running low
            </p>
            {lowStockItems.slice(0, 3).map((p) => (
              <p key={p.id} className="text-xs text-yellow-700">
                {p.name} — {(p.qty_store ?? 0) + (p.qty_warehouse ?? 0)} left (reorder at {p.reorder_level})
              </p>
            ))}
            {lowStockItems.length > 3 && (
              <p className="text-xs text-yellow-600 mt-0.5">
                +{lowStockItems.length - 3} more — tap to view
              </p>
            )}
          </button>
        )}

        {/* Quick nav grid */}
        <section>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Quick Actions</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'New Sale', icon: ShoppingCart, path: '/sales/new', highlight: true },
              { label: 'New Quotation', icon: FileText, path: '/quotations/new' },
              { label: 'New Purchase', icon: Truck, path: '/purchases/new' },
              { label: 'Add Expense', icon: Receipt, path: '/expenses/new' },
            ].map(({ label, icon: Icon, path, highlight }) => (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`lift flex items-center gap-3 p-4 text-left active:scale-95 ${
                  highlight ? 'glass-hero' : 'glass-card text-gray-800'
                }`}
              >
                <Icon className={`w-6 h-6 shrink-0 ${highlight ? 'text-white' : 'text-[var(--brand)]'}`} />
                <span className="font-semibold text-sm">{label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Stats row */}
        <section className="grid grid-cols-3 gap-3">
          {[
            { label: 'Products', icon: Package, value: productCount ?? '…', path: '/products' },
            { label: 'Customers', icon: Users, value: customerCount ?? '…', path: '/customers' },
            { label: 'Sales', icon: ReceiptText, value: saleCount ?? '…', path: '/sales' },
          ].map(({ label, icon: Icon, value, path }) => (
            <button
              key={label}
              onClick={() => path && navigate(path)}
              disabled={!path}
              className="glass-card lift p-3 text-center disabled:cursor-default"
            >
              <Icon className="w-4 h-4 mx-auto text-gray-500" />
              <p className="text-xl font-bold text-[#0f1e3d] tabular-nums mt-1">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </button>
          ))}
        </section>
      </div>
    </Layout>
  )
}
