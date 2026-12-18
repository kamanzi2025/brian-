import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_THEME, THEME_KEY, getSavedTheme, applyTheme, setTheme } from '../src/utils/theme.js'

const memory = (init = {}) => {
  const data = { ...init }
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v) }, data }
}
const fakeRoot = () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v } })

describe('theme', () => {
  it('defaults to glass', () => assert.equal(DEFAULT_THEME, 'glass'))
  it('uses the default when nothing or junk is saved', () => {
    assert.equal(getSavedTheme(memory()), DEFAULT_THEME)
    assert.equal(getSavedTheme(memory({ [THEME_KEY]: 'neon' })), DEFAULT_THEME)
  })
  it('reads a saved choice', () => {
    assert.equal(getSavedTheme(memory({ [THEME_KEY]: 'classic' })), 'classic')
  })
  it('survives blocked storage', () => {
    const broken = { getItem() { throw new Error('blocked') } }
    assert.equal(getSavedTheme(broken), DEFAULT_THEME)
  })
  it('applies data-theme on the root', () => {
    const root = fakeRoot()
    applyTheme('classic', root)
    assert.equal(root.attrs['data-theme'], 'classic')
    applyTheme('bogus', root)
    assert.equal(root.attrs['data-theme'], DEFAULT_THEME)
  })
  it('setTheme saves and applies', () => {
    const s = memory(); const root = fakeRoot()
    setTheme('classic', s, root)
    assert.equal(s.data[THEME_KEY], 'classic')
    assert.equal(root.attrs['data-theme'], 'classic')
  })
})
