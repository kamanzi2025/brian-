import { TrendingUp, TrendingDown } from 'lucide-react'
import { useCountUp } from '../hooks/useCountUp'

/**
 * Small glass stat card: muted label, large bold number, optional change.
 *   value    number (animated) or string (shown as-is)
 *   format   (n) => string, for numeric values
 *   change   optional % change; green ↑ when >= 0, red ↓ when < 0
 */
export function StatCard({ label, value, format = (n) => Math.round(n).toLocaleString('en-US'), sub, change, icon: Icon, onClick, tone = 'default' }) {
  const numeric = typeof value === 'number'
  const animated = useCountUp(numeric ? value : 0)
  const Tag = onClick ? 'button' : 'div'
  const tones = {
    default: 'text-gray-900',
    blue: 'text-blue-800',
    amber: 'text-amber-800',
    orange: 'text-orange-800',
  }

  return (
    <Tag
      onClick={onClick}
      className={`glass-card lift fade-in p-4 text-left w-full min-w-0 ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center gap-1.5 text-gray-500">
        {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
        <p className="text-xs font-medium uppercase tracking-wide truncate">{label}</p>
      </div>
      <p className={`text-2xl font-bold tabular-nums mt-1 break-all ${tones[tone]}`}>
        {numeric ? format(animated) : value}
      </p>
      <div className="flex items-center gap-2 mt-0.5 min-h-4">
        {change != null && isFinite(change) && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
              change >= 0 ? 'text-green-700' : 'text-red-600'
            }`}
          >
            {change >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {Math.abs(change).toFixed(1)}%
          </span>
        )}
        {sub && <span className="text-xs text-gray-500">{sub}</span>}
      </div>
    </Tag>
  )
}
