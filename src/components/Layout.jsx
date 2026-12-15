import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { BottomNav } from './BottomNav'
import { GlassSidebar } from './GlassSidebar'
import { useSyncStatus } from '../sync/useSyncStatus'

export function Layout({ children, title, showBack = false, action }) {
  const navigate = useNavigate()
  useSyncStatus()

  return (
    <div className="min-h-screen flex flex-col pb-24 lg:pb-6 lg:pl-60">
      <div className="app-bg" aria-hidden="true" />
      <GlassSidebar />

      {/* Top bar */}
      <header className="glass-shell border-b text-gray-900 px-4 py-3 flex items-center gap-3 sticky top-0 z-30 print:hidden">
        {showBack && (
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-8 h-8 -ml-1 rounded-full text-gray-600 hover:text-gray-900 hover:bg-white/60 shrink-0"
            aria-label="Go back"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2.5} />
          </button>
        )}

        <h1 className="flex-1 font-bold text-lg tracking-tight truncate">
          {title ?? 'AutoParts Store Manager'}
        </h1>

        {action && <div className="shrink-0">{action}</div>}
      </header>

      {/* Page content */}
      <main className="flex-1 p-4 max-w-4xl mx-auto w-full fade-in">{children}</main>

      <BottomNav />
    </div>
  )
}
