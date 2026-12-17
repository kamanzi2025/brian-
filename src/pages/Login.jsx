import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'

export function Login() {
  const { signIn, sendPasswordReset } = useAuth()
  const [mode, setMode] = useState('signin') // 'signin' | 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [resetSent, setResetSent] = useState(false)

  function switchMode(m) {
    setMode(m)
    setError(null)
    setResetSent(false)
  }

  async function handleSignIn(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await signIn(email, password)
    if (error) setError(error.message)

    setLoading(false)
  }

  async function handleForgot(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    await sendPasswordReset(email)
    // Always show the same outcome whether or not the email is registered —
    // Supabase doesn't tell the client either way, on purpose.
    setLoading(false)
    setResetSent(true)
  }

  return (
    <div className="min-h-screen bg-blue-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">AutoParts Store Manager</h1>

        <form onSubmit={mode === 'forgot' ? handleForgot : handleSignIn} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="you@example.com"
            />
            {mode === 'forgot' && resetSent && (
              <p className="text-sm text-green-700 mt-1.5">Link sent to email</p>
            )}
          </div>

          {mode === 'signin' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="••••••••"
              />
            </div>
          )}

          {error && (
            <p className="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-lg py-2 transition-colors"
          >
            {loading
              ? mode === 'forgot' ? 'Sending…' : 'Signing in…'
              : mode === 'forgot' ? (resetSent ? 'Resend Link' : 'Send Reset Link') : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => switchMode(mode === 'forgot' ? 'signin' : 'forgot')}
            className="w-full text-center text-sm text-blue-700 hover:text-blue-800"
          >
            {mode === 'forgot' ? 'Back to Sign In' : 'Forgot password?'}
          </button>
        </form>
      </div>
    </div>
  )
}
