import { useState, useEffect, createContext, useContext } from 'react'
import { supabase } from '../db/supabase'

const AuthContext = createContext(null)

const NO_SUPABASE = !import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY
const LOCAL_SESSION = { user: { id: 'local', email: 'local@device' }, local: true }

export function AuthProvider({ children }) {
  const [session, setSession] = useState(NO_SUPABASE ? LOCAL_SESSION : undefined)
  // Set only when the user arrived via a password-recovery email link.
  // Takes priority over the normal session check so we show the "set a new
  // password" screen instead of dropping them straight into the app.
  const [isRecovery, setIsRecovery] = useState(false)

  useEffect(() => {
    if (NO_SUPABASE) return

    // Get the current session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    // Listen for sign-in / sign-out events
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session)
      if (event === 'PASSWORD_RECOVERY') setIsRecovery(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = (email, password) =>
    NO_SUPABASE
      ? Promise.resolve({ data: { session: LOCAL_SESSION }, error: null })
      : supabase.auth.signInWithPassword({ email, password })

  const signOut = () => {
    if (NO_SUPABASE) { setSession(null); return Promise.resolve() }
    return supabase.auth.signOut()
  }

  // Always resolves the same way regardless of whether the email is actually
  // registered — Supabase doesn't report that distinction back to the client,
  // which is deliberate: it stops a stranger from using this form to find out
  // which emails have accounts.
  const sendPasswordReset = (email) =>
    NO_SUPABASE
      ? Promise.resolve({ data: {}, error: null })
      : supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + import.meta.env.BASE_URL,
        })

  const updatePassword = (password) =>
    NO_SUPABASE
      ? Promise.resolve({ data: {}, error: null })
      : supabase.auth.updateUser({ password })

  const clearRecovery = () => setIsRecovery(false)

  return (
    <AuthContext.Provider
      value={{ session, isRecovery, signIn, signOut, sendPasswordReset, updatePassword, clearRecovery }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
