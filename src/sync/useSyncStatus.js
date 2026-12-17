import { useState, useEffect, useCallback, useRef } from 'react'
import { runSync } from './syncEngine'
import { SUPABASE_CONFIGURED } from '../db/supabase'

// Possible states shown in the UI
// 'idle'    — authenticated, online, sync not running
// 'syncing' — sync in progress
// 'synced'  — last sync completed successfully
// 'offline' — browser reports no network connection
// 'error'   — last sync attempt failed

// The last sync error, shared with pages outside this hook (the Home banner)
// since the header status pill was removed.
export const SYNC_ERROR_KEY = 'autoparts_lastSyncError'
export const SYNC_ERROR_EVENT = 'autoparts:sync-error'

function reportSyncError(message) {
  if (message) localStorage.setItem(SYNC_ERROR_KEY, message)
  else localStorage.removeItem(SYNC_ERROR_KEY)
  window.dispatchEvent(new Event(SYNC_ERROR_EVENT))
}

// Fired after every sync attempt (success or failure).
export const SYNC_FINISHED_EVENT = 'autoparts:sync-finished'

/**
 * True while this device has never completed a sync and the first download
 * is still running, i.e. local data may be empty. Reports use it to show a
 * loading state instead of zeros. Becomes false after the first attempt
 * ends, even if it failed, so reports are never blocked indefinitely.
 */
export function useFirstSyncPending() {
  const initial = () =>
    SUPABASE_CONFIGURED && navigator.onLine && !localStorage.getItem('autoparts_lastSyncedAt')
  const [pending, setPending] = useState(initial)
  useEffect(() => {
    if (!pending) return
    const done = () => setPending(false)
    window.addEventListener(SYNC_FINISHED_EVENT, done)
    return () => window.removeEventListener(SYNC_FINISHED_EVENT, done)
  }, [pending])
  return pending
}

export function useLastSyncError() {
  const [message, setMessage] = useState(() => localStorage.getItem(SYNC_ERROR_KEY))
  useEffect(() => {
    const update = () => setMessage(localStorage.getItem(SYNC_ERROR_KEY))
    window.addEventListener(SYNC_ERROR_EVENT, update)
    return () => window.removeEventListener(SYNC_ERROR_EVENT, update)
  }, [])
  return message
}

export function useSyncStatus() {
  const [status, setStatus] = useState(SUPABASE_CONFIGURED ? 'idle' : 'local')
  const [lastSyncedAt, setLastSyncedAt] = useState(
    () => localStorage.getItem('autoparts_lastSyncedAt') ?? null
  )
  const [error, setError] = useState(null)
  const syncingRef = useRef(false) // guard against concurrent sync runs

  const sync = useCallback(async () => {
    if (syncingRef.current) return // already running
    if (!navigator.onLine) {
      setStatus('offline')
      return
    }

    syncingRef.current = true
    setStatus('syncing')
    setError(null)

    try {
      const syncedAt = await runSync()
      setLastSyncedAt(syncedAt)
      setStatus('synced')
      reportSyncError(null)
    } catch (err) {
      console.error('Sync error:', err)
      setError(err.message)
      setStatus('error')
      reportSyncError(err.message)
    } finally {
      syncingRef.current = false
      window.dispatchEvent(new Event(SYNC_FINISHED_EVENT))
    }
  }, [])

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) return

    // Sync on mount. Deferred one tick: sync() sets state straight away, and
    // doing that synchronously inside an effect forces an extra render. It also
    // means React's dev double-mount cancels the first call instead of syncing twice.
    const first = setTimeout(sync, 0)

    // Sync whenever the browser regains network connectivity
    const handleOnline = () => sync()
    const handleOffline = () => setStatus('offline')

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Sync every 5 minutes while the app is open and online
    const interval = setInterval(() => {
      if (navigator.onLine) sync()
    }, 5 * 60 * 1000)

    return () => {
      clearTimeout(first)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearInterval(interval)
    }
  }, [sync])

  return { status, lastSyncedAt, error, sync }
}
