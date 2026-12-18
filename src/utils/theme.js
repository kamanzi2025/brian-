// Look of the app: 'glass' (blue glass design) or 'classic' (the plain look from before).
// The choice lives only on this device (localStorage); it is never synced.
export const THEMES = ['classic', 'glass']
export const DEFAULT_THEME = 'glass' // the ONE place that decides the default look
export const THEME_KEY = 'autoparts.theme'

export function normalizeTheme(value) {
  return THEMES.includes(value) ? value : DEFAULT_THEME
}

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** Saved theme, or DEFAULT_THEME when nothing (or something unknown) is saved or storage is blocked. */
export function getSavedTheme(storage = defaultStorage()) {
  try {
    return normalizeTheme(storage?.getItem(THEME_KEY))
  } catch {
    return DEFAULT_THEME
  }
}

/** Sets data-theme on the root element; CSS in index.css does the rest. */
export function applyTheme(theme, root = globalThis.document?.documentElement) {
  const t = normalizeTheme(theme)
  root?.setAttribute('data-theme', t)
  return t
}

/** Applies and saves a choice. Saving may fail (private mode); the look still changes. */
export function setTheme(theme, storage = defaultStorage(), root) {
  const t = applyTheme(theme, root)
  try {
    storage?.setItem(THEME_KEY, t)
  } catch { /* ignore */ }
  return t
}

/** Call once before the first render so there is no flash of the wrong look. */
export function initTheme() {
  return applyTheme(getSavedTheme())
}
