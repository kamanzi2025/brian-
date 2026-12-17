// In-memory stand-in for the Supabase server. It mimics what matters for sync:
//  * upsert by id; a BEFORE INSERT OR UPDATE trigger stamps updated_at (server clock)
//  * select * order(updated_at, id) gte(updated_at) range(from, to)
//  * a column whitelist per table, like the real schema (unknown column => error)
//  * a table with no columns entry does not exist (=> error, like a missing migration)
export const SUPABASE_CONFIGURED = true
export const server = { tables: {}, columns: {}, clock: 0, log: [] }

const ANY = { includes: () => true }
const TABLES_WITHOUT_V8 = [
  'products', 'customers', 'suppliers', 'sales', 'purchases', 'expenses', 'payments',
  'quotations', 'returns', 'stock_movements', 'supplier_tabs',
  'sale_items', 'purchase_items', 'quotation_items', 'return_items',
]

/** Fresh empty server. `v8: false` simulates a database where migration v8 has not been run. */
export function resetServer({ v8 = true } = {}) {
  server.tables = {}
  server.clock = 0
  server.log = []
  server.columns = Object.fromEntries(TABLES_WITHOUT_V8.map((t) => [t, ANY]))
  if (v8) {
    server.columns.fixed_expense_config = [
      'id', 'rent', 'salaries', 'electricity', 'water', 'fuel', 'bank_loan', 'other_fixed',
      'start_date', 'end_date', 'updated_at', 'synced',
    ]
    server.columns.loans = [
      'id', 'name', 'lender', 'monthly_amount', 'start_date', 'end_date', 'note', 'deleted',
      'updated_at', 'synced',
    ]
  }
}
resetServer()

const stamp = () => new Date(Date.UTC(2030, 0, 1) + (server.clock += 1000)).toISOString()
const missing = (t) => ({ message: `relation "${t}" does not exist` })

export const supabase = {
  auth: { getSession: async () => ({ data: { session: { user: 'owner' } } }) },
  from(table) {
    return {
      async upsert(rows) {
        if (!server.columns[table]) return { error: missing(table) }
        for (const r of rows) {
          for (const k of Object.keys(r)) {
            if (!server.columns[table].includes(k)) return { error: { message: `column "${k}" of "${table}" does not exist` } }
          }
          if (typeof r.id !== 'string' || !/^[0-9a-f-]{36}$/.test(r.id)) {
            return { error: { message: `invalid input syntax for type uuid: "${r.id}"` } }
          }
        }
        const t = (server.tables[table] ??= new Map())
        for (const r of rows) t.set(r.id, { ...r, updated_at: stamp() })
        server.log.push(`upsert ${table} x${rows.length}`)
        return { error: null }
      },
      select() {
        const q = { gte: null, from: 0, to: 1e9 }
        const api = {
          order: () => api,
          gte: (_col, v) => { q.gte = v; return api },
          range: (a, b) => { q.from = a; q.to = b; return api },
          then(resolve) {
            if (!server.columns[table]) return resolve({ data: null, error: missing(table) })
            let rows = [...(server.tables[table] ?? new Map()).values()]
            if (q.gte) rows = rows.filter((r) => r.updated_at >= q.gte)
            rows.sort((a, b) => a.updated_at.localeCompare(b.updated_at) || a.id.localeCompare(b.id))
            resolve({ data: rows.slice(q.from, q.to + 1).map((r) => ({ ...r })), error: null })
          },
        }
        return api
      },
    }
  },
}
