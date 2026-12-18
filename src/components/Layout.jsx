import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { BottomNav } from './BottomNav'
import { GlassSidebar } from './GlassSidebar'
import { useSyncStatus } from '../sync/useSyncStatus'

export function Layout({ children, title, showBack = false, action }) {
  const navigate = useNavigate()
  const onSearchPage = useLocation().pathname === '/search'
  useSyncStatus()

  return (
    <div className="min-h-screen flex flex-col pb-24 lg:pb-6 lg:pl-60">
      <div className="app-bg" aria-hidden="true" />
      <GlassSidebar />

      {/* Top bar */}
      <header className="glass-shell border-b text-gray-900 px-3 min-[400px]:px-4 py-3 flex items-center gap-2 min-[400px]:gap-3 sticky top-0 z-30 print:hidden">
        {showBack && (
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-8 h-8 -ml-1 rounded-full text-gray-600 hover:text-gray-900 hover:bg-white/60 shrink-0"
            aria-label="Go back"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2.5} />
          </button>
        )}

        <h1 className="flex-1 font-bold text-base min-[400px]:text-lg tracking-tight truncate">
          {title ?? 'AutoParts Store Manager'}
        </h1>

        {!onSearchPage && (
          <Link
            to="/search"
            aria-label="Search"
            className="flex items-center justify-center w-8 h-8 rounded-full text-gray-600 hover:text-gray-900 hover:bg-white/60 shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="M21 21l-4.3-4.3" />
            </svg>
          </Link>
        )}

        {action && <div className="shrink-0">{action}</div>}
      </header>

      {/* Page content */}
      <main className="flex-1 p-4 max-w-4xl mx-auto w-full fade-in">{children}</main>

      <BottomNav />
    </div>
  )
}
