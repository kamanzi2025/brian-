import { useState } from 'react'
import { db } from '../db/db'
import { nowIso } from '../utils/format'
import { parseCsv, planImport, buildTemplate } from '../utils/productImport'
import { NO_PART_NUMBER } from '../utils/productInfo'

const STATUS_STYLE = {
  update: { label: 'Will update', cls: 'bg-green-100 text-green-700' },
  nochange: { label: 'No change', cls: 'bg-gray-100 text-gray-500' },
  review: { label: 'Needs manual review', cls: 'bg-amber-100 text-amber-700' },
  unmatched: { label: 'Not matched', cls: 'bg-red-100 text-red-700' },
  skip: { label: 'Skipped', cls: 'bg-gray-100 text-gray-500' },
}

function Change({ label, from, to }) {
  return (
    <p className="text-xs text-gray-600 break-words">
      <span className="text-gray-400">{label}: </span>
      <span className="line-through text-gray-400">{from || '—'}</span>
      {' → '}
      <span className="font-semibold text-gray-800">{to}</span>
    </p>
  )
}

/**
 * Bulk-update part numbers / descriptions of existing products from a CSV.
 * Only `sku` and `description` are ever written — never prices or stock.
 */
export function ProductImportModal({ products, onClose }) {
  const [plan, setPlan] = useState(null)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [report, setReport] = useState(null)

  function downloadTemplate() {
    const blob = new Blob([buildTemplate(products)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'product-part-numbers-template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    setPlan(null)
    setReport(null)
    setFileName(file.name)
    if (/\.xlsx?$/i.test(file.name)) {
      setError('Excel files must be saved as CSV first: in Excel choose File → Save As → "CSV UTF-8 (Comma delimited)".')
      return
    }
    try {
      const result = planImport(parseCsv(await file.text()), products)
      if (result.error) setError(result.error)
      else setPlan(result.results)
    } catch (err) {
      setError(`Could not read the file: ${err.message}`)
    }
  }

  const toUpdate = plan?.filter((r) => r.status === 'update') ?? []
  const counts = (plan ?? []).reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }), {})

  async function applyImport() {
    setSaving(true)
    setError(null)
    try {
      const now = nowIso()
      await db.transaction('rw', db.products, async () => {
        for (const r of toUpdate) {
          await db.products.update(r.product.id, { ...r.changes, updated_at: now, synced: 0 })
        }
      })
      setReport({
        updated: toUpdate.length,
        problems: plan.filter((r) => r.status === 'unmatched' || r.status === 'review'),
      })
      setPlan(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white w-full sm:max-w-lg sm:mx-4 rounded-t-2xl sm:rounded-2xl flex flex-col max-h-[90vh] shadow-2xl">
        <div className="flex items-center gap-3 px-4 py-3 border-b shrink-0">
          <p className="flex-1 font-bold text-gray-800">Import part numbers</p>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto flex-1 overscroll-contain px-4 py-4 space-y-4">
          {/* Step 1 + 2 */}
          {!report && (
            <div className="space-y-3 text-sm text-gray-600">
              <p>
                Update the <strong>part number</strong> and <strong>description</strong> of existing products from a
                CSV file. Prices and stock are never changed, and empty cells leave the current value as it is.
              </p>
              <button
                onClick={downloadTemplate}
                className="w-full border border-blue-300 text-blue-700 rounded-xl py-2.5 font-semibold hover:bg-blue-50"
              >
                ⬇ Download template (all {products.length} products)
              </button>
              <p className="text-xs text-gray-400">
                Fill in the template in Excel, then save it as CSV. Keep the <code>id</code> column: it
                tells apart products that share the same name.
              </p>
              <label className="block w-full border-2 border-dashed border-blue-300 text-blue-600 rounded-xl py-3 text-center font-semibold cursor-pointer hover:bg-blue-50">
                {fileName ? `Choose another file (${fileName})` : 'Choose CSV file…'}
                <input type="file" accept=".csv,text/csv,.xlsx,.xls" onChange={handleFile} className="hidden" />
              </label>
            </div>
          )}

          {error && <p className="text-red-600 bg-red-50 rounded-xl px-4 py-3 text-sm">{error}</p>}

          {/* Preview */}
          {plan && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(STATUS_STYLE).map(([key, { label, cls }]) =>
                  counts[key] ? (
                    <span key={key} className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cls}`}>
                      {counts[key]} {label.toLowerCase()}
                    </span>
                  ) : null
                )}
              </div>

              <div className="border border-gray-100 rounded-xl divide-y divide-gray-50">
                {plan.map((r) => {
                  const st = STATUS_STYLE[r.status]
                  return (
                    <div key={r.rowNum} className="px-3 py-2.5 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-gray-800 break-words min-w-0">
                          <span className="text-gray-400 font-normal">Row {r.rowNum} · </span>
                          {r.product?.name ?? (r.input.name || r.input.id || '—')}
                        </p>
                        <span className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full ${st.cls}`}>
                          {st.label}
                        </span>
                      </div>
                      {r.reason && <p className="text-xs text-gray-500">{r.reason}</p>}
                      {r.changes?.sku && <Change label="Part number" from={r.product.sku} to={r.changes.sku} />}
                      {r.changes?.description && (
                        <Change label="Description" from={r.product.description} to={r.changes.description} />
                      )}
                      {r.status === 'review' && r.candidates?.length > 0 && (
                        <ul className="text-xs text-gray-500 list-disc pl-4">
                          {r.candidates.map((p) => (
                            <li key={p.id} className="break-all">
                              {p.name} · {p.sku || NO_PART_NUMBER} · retail {p.selling_price ?? 0} · id {p.id}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Result */}
          {report && (
            <div className="space-y-3">
              <p className="bg-green-50 text-green-700 rounded-xl px-4 py-3 text-sm font-semibold">
                ✓ {report.updated} product{report.updated !== 1 ? 's' : ''} updated.
              </p>
              {report.problems.length > 0 && (
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-gray-700">
                    {report.problems.length} row{report.problems.length !== 1 ? 's' : ''} not imported:
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1">
                    {report.problems.map((r) => (
                      <li key={r.rowNum} className="break-words">
                        Row {r.rowNum} ({r.input.name || r.input.id || '—'}): {r.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t shrink-0">
          {plan ? (
            <button
              onClick={applyImport}
              disabled={saving || toUpdate.length === 0}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold rounded-xl py-3"
            >
              {saving ? 'Saving…' : `Update ${toUpdate.length} product${toUpdate.length !== 1 ? 's' : ''}`}
            </button>
          ) : (
            <button onClick={onClose} className="w-full border border-gray-200 text-gray-600 font-semibold rounded-xl py-3">
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
