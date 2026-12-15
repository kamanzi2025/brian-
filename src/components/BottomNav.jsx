import { NavLink } from 'react-router-dom'
import { Home, Package, Plus, Truck, MoreHorizontal } from 'lucide-react'

const tabs = [
  { to: '/', label: 'Home', icon: Home, exact: true },
  { to: '/products', label: 'Stock', icon: Package },
  { to: '/sales/new', label: 'New Sale', icon: Plus, primary: true },
  { to: '/purchases/new', label: 'Purchase', icon: Truck },
  { to: '/more', label: 'More', icon: MoreHorizontal },
]

/** Phone / tablet navigation. Hidden on desktop, where the sidebar is used. */
export function BottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 glass-shell border-t flex safe-bottom print:hidden">
      {tabs.map(({ to, label, icon: Icon, primary, exact }) => (
        <NavLink
          key={to}
          to={to}
          end={exact}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-[11px] font-medium transition-colors ${
              !primary && isActive ? 'text-[var(--hero-to)]' : 'text-gray-600'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {primary ? (
                <span className="w-12 h-12 -mt-5 mb-0.5 rounded-full glass-hero flex items-center justify-center">
                  <Icon className="w-7 h-7 text-white" strokeWidth={2.5} />
                </span>
              ) : (
                <Icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 2} />
              )}
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
