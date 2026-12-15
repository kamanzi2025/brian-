import { todayKigali } from './dates'

export const fmt = (n) =>
  Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

// Business date: today's calendar date in Kigali (see utils/dates.js).
export const today = () => todayKigali()

export const nowIso = () => new Date().toISOString()

export const newId = () => crypto.randomUUID()
