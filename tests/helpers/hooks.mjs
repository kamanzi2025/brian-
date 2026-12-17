// Node ESM resolve hook for the tests.
//  1. src/ uses Vite-style extensionless imports ('../utils/dates'); Node needs
//     the extension, so try .js and .jsx.
//  2. '../db/supabase' (the real network client) is swapped for the in-memory
//     fake, so no test can ever reach a real Supabase project.
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const FAKE = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'fakeSupabase.mjs')).href

export async function resolve(specifier, context, nextResolve) {
  if (/db\/supabase$/.test(specifier)) return { url: FAKE, shortCircuit: true }
  if (specifier.startsWith('.') && context.parentURL && !/\.\w+$/.test(specifier)) {
    const base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier)
    for (const ext of ['.js', '.jsx']) {
      if (existsSync(base + ext)) return { url: pathToFileURL(base + ext).href, shortCircuit: true }
    }
  }
  return nextResolve(specifier, context)
}
