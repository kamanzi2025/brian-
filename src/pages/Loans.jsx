import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { Layout } from '../components/Layout'
import { newId, nowIso } from '../utils/format'
import { todayKigali, lastDayOfMonth, formatCalendarDate } from '../utils/dates'
import { pickFixedConfig } from '../db/fixedConfig'
import { MoneyInput } from '../components/MoneyInput'
import { ListSearch } from '../components/ListSearch'
import { loanMatches } from '../utils/search'
import { findLoanLikeItems } from '../reports/loans'

const inputCls =
  'w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white'
const fmt = (n) => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })
const monthText = (iso) => formatCalendarDate(iso, { month: 'short', year: 'numeric' })

const EMPTY = { name: '', lender: '', monthly_amount: '', start_month: '', end_month: '', note: '' }

export function Loans() {
  const loans = useLiveQuery(() => db.loans.toArray(), [])
  const config = useLiveQuery(async () => pickFixedConfig(await db.fixed_expense_config.toArray()), [])
  const loanExpenses = useLiveQuery(
    () => db.expenses.filter((e) => e.category === 'Bank Loan').toArray(),
    []
  )

  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))

  const [search, setSearch] = useState('')
  const allLive = (loans ?? []).filter((l) => !l.deleted)
  const live = allLive.filter((l) => loanMatches(search, l))
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
  const today = todayKigali()

  // Loans recorded outside this page: counted once only if they are moved here.
  const elsewhere = findLoanLikeItems({ config, expenses: loanExpenses ?? [] })

  function startEdit(l) {
    setEditingId(l.id)
    setError('')
    setForm({
      name: l.name ?? '',
      lender: l.lender ?? '',
      monthly_amount: String(l.monthly_amount ?? ''),
      start_month: l.start_date?.slice(0, 7) ?? '',
      end_month: l.end_date?.slice(0, 7) ?? '',
      note: l.note ?? '',
    })
  }

  function reset() {
    setEditingId(null)
    setForm(EMPTY)
    setError('')
  }

  async function handleSave() {
    const amount = parseFloat(form.monthly_amount)
    if (!form.name.trim()) return setError('Give the loan a name.')
    if (!(amount > 0)) return setError('Enter the amount paid each month.')
    if (!form.start_month) return setError('Choose the month the loan starts.')
    if (form.end_month && form.end_month < form.start_month) return setError('The end month is before the start month.')

    await db.loans.put({
      id: editingId ?? newId(),
      name: form.name.trim(),
      lender: form.lender.trim() || null,
      monthly_amount: amount,
      start_date: `${form.start_month}-01`,
      end_date: form.end_month ? lastDayOfMonth(form.end_month) : null,
      note: form.note.trim() || null,
      deleted: false,
      updated_at: nowIso(),
      synced: 0,
    })
    reset()
  }

  // Soft delete: the row stays, flagged, so the removal syncs to every device.
  async function handleDelete(l) {
    if (!window.confirm(`Remove loan "${l.name}"? Reports will stop charging it on every device.`)) return
    await db.loans.update(l.id, { deleted: true, updated_at: nowIso(), synced: 0 })
    if (editingId === l.id) reset()
  }

  return (
    <Layout title="Loans" showBack>
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
          <p className="text-sm text-blue-700">
            Each loan is charged its monthly amount once for every calendar month from the start
            month to the end month (never future months). Leave the end month empty if it is still
            running. Loans sync to all your devices.
          </p>
        </div>

        {elsewhere.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 space-y-1">
            <p className="text-sm font-semibold text-amber-800">Loan amounts found outside Loans</p>
            <ul className="text-sm text-amber-700 list-disc pl-5">
              {elsewhere.slice(0, 6).map((it, i) => (
                <li key={i}>{it.label} — {fmt(it.amount)}</li>
              ))}
            </ul>
            <p className="text-xs text-amber-700">
              In months where a loan below applies, these are ignored in reports so nothing is
              counted twice. In other months they still count. Add the loan here, then set the{' '}
              <Link to="/fixed-expenses" className="underline">fixed Bank Loan</Link> to 0.
            </p>
          </div>
        )}

        {allLive.length > 0 && (
          <ListSearch value={search} onChange={setSearch} placeholder="Search name, lender, amount…" />
        )}

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm divide-y divide-gray-50">
          {loans === undefined && <p className="px-4 py-6 text-sm text-gray-400 text-center">Loading…</p>}
          {loans && allLive.length === 0 && (
            <p className="px-4 py-6 text-sm text-gray-400 text-center">No loans yet. Add one below.</p>
          )}
          {loans && allLive.length > 0 && live.length === 0 && (
            <p className="px-4 py-6 text-sm text-gray-400 text-center">No loans match your search.</p>
          )}
          {live.map((l) => {
            const ended = l.end_date && l.end_date < today
            return (
              <div key={l.id} className="px-4 py-3 flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 truncate">{l.name}{l.lender ? ` · ${l.lender}` : ''}</p>
                  <p className="text-sm text-gray-500">
                    <span className="whitespace-nowrap">{fmt(l.monthly_amount)} / month</span> · {monthText(l.start_date)} →{' '}
                    {l.end_date ? monthText(l.end_date) : 'ongoing'}
                    {ended ? ' (finished)' : ''}
                  </p>
                </div>
                <button onClick={() => startEdit(l)} className="text-sm text-blue-700 font-medium">Edit</button>
                <button onClick={() => handleDelete(l)} className="text-sm text-red-600 font-medium">Remove</button>
              </div>
            )
          })}
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-3">
          <p className="font-semibold text-gray-800">{editingId ? 'Edit loan' : 'Add a loan'}</p>
          <input className={inputCls} placeholder="Name (e.g. Equity Bank loan)" value={form.name}
            onChange={(e) => set('name', e.target.value)} />
          <input className={inputCls} placeholder="Lender (optional)" value={form.lender}
            onChange={(e) => set('lender', e.target.value)} />
          <MoneyInput className={inputCls}
            placeholder="Amount per month" value={form.monthly_amount}
            onChange={(v) => set('monthly_amount', v)} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start month</label>
              <input type="month" className={inputCls} value={form.start_month}
                max={form.end_month || undefined} onChange={(e) => set('start_month', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End month</label>
              <input type="month" className={inputCls} value={form.end_month}
                min={form.start_month || undefined} onChange={(e) => set('end_month', e.target.value)} />
            </div>
          </div>
          <input className={inputCls} placeholder="Note (optional)" value={form.note}
            onChange={(e) => set('note', e.target.value)} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-3">
            <button onClick={handleSave} className="flex-1 bg-blue-700 text-white font-bold rounded-xl py-3.5 text-base">
              {editingId ? 'Save changes' : 'Add loan'}
            </button>
            {editingId && (
              <button onClick={reset} className="px-5 rounded-xl border border-gray-200 text-gray-600 font-medium">Cancel</button>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
