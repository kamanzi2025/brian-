// Bulk import of part numbers / descriptions for EXISTING products.
// Pure functions (no DB access) so the matching rules are easy to test.

// ─── CSV ─────────────────────────────────────────────────────────────────────

export function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, '')
  // Excel in some locales saves with ";" — pick whichever appears in the header.
  const firstLine = src.split(/\r?\n/, 1)[0] ?? ''
  const delim = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ','

  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++ }
        else inQuotes = false
      } else field += c
    } else if (c === '"') inQuotes = true
    else if (c === delim) { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += c
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

function csvCell(v) {
  const s = v == null ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(rows) {
  // BOM so Excel opens it as UTF-8.
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

// ─── Template ────────────────────────────────────────────────────────────────

export const TEMPLATE_HEADERS = ['id', 'product name', 'part number', 'description', 'retail price (info only)']

// Pre-filled with every product so duplicates can be told apart by id/price.
export function buildTemplate(products) {
  const rows = [...products]
    .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
    .map((p) => [p.id, p.name ?? '', p.sku ?? '', p.description ?? '', p.selling_price ?? 0])
  return toCsv([TEMPLATE_HEADERS, ...rows])
}

// ─── Header mapping ──────────────────────────────────────────────────────────

const HEADER_ALIASES = {
  id: ['id', 'product id'],
  name: ['product name', 'name', 'product', 'item', 'item name'],
  sku: ['part number', 'part no', 'part no.', 'part_number', 'partnumber', 'sku', 'part #'],
  description: ['description', 'desc', 'details'],
}

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ')

export function mapHeaders(headerRow) {
  const map = {}
  headerRow.forEach((h, idx) => {
    const n = norm(h)
    for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
      if (map[key] === undefined && aliases.includes(n)) map[key] = idx
    }
  })
  return map
}

// ─── Matching ────────────────────────────────────────────────────────────────

/**
 * Returns one result per data row:
 *   { rowNum, input:{id,name,sku,description}, status, reason?, product?, candidates?, changes? }
 * status: 'update' | 'nochange' | 'review' | 'unmatched' | 'skip'
 * Blank cells never clear existing values.
 */
export function planImport(rows, products) {
  if (rows.length === 0) return { error: 'The file is empty.' }
  const cols = mapHeaders(rows[0])
  if (cols.name === undefined && cols.id === undefined) {
    return { error: 'Missing a "product name" (or "id") column. Download the template to see the expected columns.' }
  }
  if (cols.sku === undefined && cols.description === undefined) {
    return { error: 'Missing a "part number" or "description" column — nothing to update.' }
  }

  const byId = new Map(products.map((p) => [p.id, p]))
  const byName = new Map()
  const bySku = new Map()
  for (const p of products) {
    const n = norm(p.name)
    byName.set(n, [...(byName.get(n) ?? []), p])
    const s = norm(p.sku)
    if (s) bySku.set(s, [...(bySku.get(s) ?? []), p])
  }

  const cell = (r, key) => (cols[key] === undefined ? '' : String(r[cols[key]] ?? '').trim())
  const claimed = new Map() // product.id -> rowNum, to catch the same product twice in one file
  const results = []

  rows.slice(1).forEach((r, i) => {
    const rowNum = i + 2 // spreadsheet row number (header is row 1)
    const input = { id: cell(r, 'id'), name: cell(r, 'name'), sku: cell(r, 'sku'), description: cell(r, 'description') }
    const base = { rowNum, input }

    if (!input.sku && !input.description) {
      results.push({ ...base, status: 'skip', reason: 'No part number or description given' })
      return
    }

    // 1. Exact id
    let product = null
    if (input.id) {
      product = byId.get(input.id)
      if (!product) {
        results.push({ ...base, status: 'unmatched', reason: 'ID not found' })
        return
      }
      if (input.name && norm(product.name) !== norm(input.name)) {
        results.push({ ...base, status: 'review', reason: `ID belongs to "${product.name}", not "${input.name}"`, candidates: [product] })
        return
      }
    }

    // 2. Existing part number (only when it agrees with the name, if one is given)
    if (!product && input.sku) {
      const hits = (bySku.get(norm(input.sku)) ?? []).filter((p) => !input.name || norm(p.name) === norm(input.name))
      if (hits.length === 1) product = hits[0]
    }

    // 3. Name
    if (!product) {
      const hits = byName.get(norm(input.name)) ?? []
      if (hits.length === 0) {
        results.push({ ...base, status: 'unmatched', reason: input.name ? 'No product with this name' : 'No name or ID' })
        return
      }
      if (hits.length > 1) {
        results.push({ ...base, status: 'review', reason: `${hits.length} products share this name — add the id column to pick one`, candidates: hits })
        return
      }
      product = hits[0]
    }

    if (claimed.has(product.id)) {
      results.push({ ...base, status: 'review', reason: `Same product as row ${claimed.get(product.id)}`, product })
      return
    }
    claimed.set(product.id, rowNum)

    const changes = {}
    if (input.sku && input.sku !== (product.sku ?? '')) {
      const owners = (bySku.get(norm(input.sku)) ?? []).filter((p) => p.id !== product.id)
      if (owners.length) {
        results.push({ ...base, status: 'review', reason: `Part number already used by "${owners[0].name}"`, product, candidates: owners })
        return
      }
      changes.sku = input.sku
    }
    if (input.description && input.description !== (product.description ?? '')) {
      changes.description = input.description
    }

    results.push({
      ...base,
      product,
      changes,
      status: Object.keys(changes).length ? 'update' : 'nochange',
    })
  })

  return { results }
}
