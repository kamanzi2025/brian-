import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Layout } from '../components/Layout'
import { GROUPS, MIN_QUERY_LENGTH, searchAll } from '../utils/search'

const PREVIEW = 5
const DEBOUNCE_MS = 200

export function Search() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [input, setInput] = useState(params.get('q') ?? '')
  const [results, setResults] = useState(null)
  const [expanded, setExpanded] = useState({})
  const inputRef = useRef(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  // Debounced search; the typed text is kept in the URL so Back returns to it.
  useEffect(() => {
    const q = input.trim()
    let cancelled = false
    const t = setTimeout(async () => {
      setParams(q ? { q } : {}, { replace: true })
      if (q.length < MIN_QUERY_LENGTH) { setResults(null); return }
      try {
        const r = await searchAll(q)
        if (!cancelled) { setResults(r); setExpanded({}) }
      } catch {
        if (!cancelled) setResults(null)
      }
    }, DEBOUNCE_MS)
    return () => { cancelled = true; clearTimeout(t) }
  }, [input, setParams])

  const total = results ? GROUPS.reduce((n, g) => n + results[g.key].length, 0) : 0

  return (
    <Layout title="Search" showBack>
      <div className="space-y-4 pb-4">
        <input
          ref={inputRef}
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Invoice no., part number, customer, amount…"
          className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        />

        {input.trim().length < MIN_QUERY_LENGTH && (
          <p className="text-center text-gray-400 text-sm py-8">
            Type at least {MIN_QUERY_LENGTH} characters to search invoices, products, customers, suppliers, expenses and pages.
          </p>
        )}

        {results && total === 0 && (
          <p className="text-center text-gray-500 py-8">No results for “{input.trim()}”.</p>
        )}

        {results && GROUPS.map(({ key, label }) => {
          const rows = results[key]
          if (rows.length === 0) return null
          const all = expanded[key]
          const shown = all ? rows : rows.slice(0, PREVIEW)
          return (
            <section key={key}>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                {label} ({rows.length})
              </p>
              <div className="space-y-2">
                {shown.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => navigate(r.to)}
                    className="w-full text-left bg-white rounded-xl border border-gray-100 shadow-sm p-3 hover:shadow-md active:bg-gray-50 flex items-center gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-800 truncate">
                        {r.title}
                        {r.voided && (
                          <span className="ml-2 text-[10px] font-bold uppercase bg-red-100 text-red-700 rounded px-1.5 py-0.5 align-middle">
                            voided
                          </span>
                        )}
                      </p>
                      {r.subtitle && <p className="text-xs text-gray-400 truncate">{r.subtitle}</p>}
                    </div>
                    {r.right && (
                      <p className={`font-bold shrink-0 ${r.voided ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                        {r.right}
                      </p>
                    )}
                  </button>
                ))}
              </div>
              {rows.length > PREVIEW && !all && (
                <button
                  onClick={() => setExpanded((e) => ({ ...e, [key]: true }))}
                  className="mt-2 text-sm font-medium text-blue-700"
                >
                  Show all {rows.length}
                </button>
              )}
            </section>
          )
        })}
      </div>
    </Layout>
  )
}
