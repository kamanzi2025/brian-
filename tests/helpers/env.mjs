// Browser stand-ins for Node: an in-memory IndexedDB (for Dexie) and localStorage.
// Import this BEFORE anything from src/.
import 'fake-indexeddb/auto'

export const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
