import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, ReceiptText, ShoppingCart, FileText, Undo2,
  Package, ArrowLeftRight, Truck, Factory,
  Users, Wallet, Receipt, CalendarClock, BarChart3, MoreHorizontal,
} from 'lucide-react'

const GROUPS = [
  {
    title: 'Sell',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/sales/new', label: 'New Sale', icon: ShoppingCart },
      { to: '/sales', label: 'Sales', icon: ReceiptText, end: true },
      { to: '/quotations', label: 'Quotations', icon: FileText },
      { to: '/returns', label: 'Returns', icon: Undo2 },
    ],
  },
  {
    title: 'Stock',
    items: [
      { to: '/products', label: 'Inventory', icon: Package },
      { to: '/stock/transfer', label: 'Stock Transfer', icon: ArrowLeftRight },
      { to: '/purchases', label: 'Purchases', icon: Truck },
      { to: '/suppliers', label: 'Suppliers', icon: Factory },
    ],
  },
  {
    title: 'Money',
    items: [
      { to: '/customers', label: 'Customers', icon: Users },
      { to: '/payments', label: 'Payments', icon: Wallet },
      { to: '/expenses', label: 'Expenses', icon: Receipt },
      { to: '/fixed-expenses', label: 'Fixed Expenses', icon: CalendarClock },
      { to: '/reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    title: 'Settings',
    items: [{ to: '/more', label: 'More', icon: MoreHorizontal }],
  },
]

/** Desktop-only (lg+) glass sidebar. Phones keep the bottom navigation. */
export function GlassSidebar() {
  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-60 flex-col glass-shell border-r print:hidden">
      <div className="px-5 py-5">
        <p className="text-base font-bold text-gray-900 tracking-tight">AutoParts</p>
        <p className="text-xs text-gray-500">Store Manager</p>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-6 space-y-5">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <p className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              {g.title}
            </p>
            <ul className="space-y-0.5">
              {g.items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-white/90 text-gray-900 shadow-sm ring-1 ring-white'
                          : 'text-gray-700 hover:bg-white/50'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-[var(--hero-to)]' : 'text-gray-500'}`} />
                        {label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  )
}
