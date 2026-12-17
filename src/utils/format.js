import { todayKigali } from './dates'

export const fmt = (n) =>
  Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

// Business date: today's calendar date in Kigali (see utils/dates.js).
// Whole-number amount for tight spaces (summary cards on a 360px phone).
export const fmtWhole = (n) =>
  Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })

export const today = () => todayKigali()

export const nowIso = () => new Date().toISOString()

export const newId = () => crypto.randomUUID()
