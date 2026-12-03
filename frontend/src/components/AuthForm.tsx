import { useState, type FormEvent } from 'react'
import { login, register } from '../api/auth'
import type { AuthResponse } from '../types/auth'

interface AuthFormProps {
  onSuccess: (data: AuthResponse) => void
}

export function AuthForm({ onSuccess }: AuthFormProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleModeChange = (nextMode: 'login' | 'register') => {
    setMode(nextMode)
    setError(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const result =
          mode === 'login'
              ? await login(email, password)
              : await register(email, password, name)
      onSuccess(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  return (
      <div className="card w-full max-w-md">
        <div className="mb-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1 dark:bg-emerald-950">
          <button
              type="button"
              onClick={() => handleModeChange('login')}
              className={`rounded-md py-2 text-sm font-medium transition ${
                  mode === 'login'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-emerald-800 dark:text-emerald-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200 dark:hover:text-white'
              }`}
          >
            Log in
          </button>
          <button
              type="button"
              onClick={() => handleModeChange('register')}
              className={`rounded-md py-2 text-sm font-medium transition ${
                  mode === 'register'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-emerald-800 dark:text-emerald-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200 dark:hover:text-white'
              }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
              <div>
                <label
                    htmlFor="name"
                    className="form-label"
                >
                  Name (optional)
                </label>
                <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John"
                    className="input-field"
                />
              </div>
          )}

          <div>
            <label
                htmlFor="email"
                className="form-label"
            >
              Email
            </label>
            <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                className="input-field"
            />
          </div>

          <div>
            <label
                htmlFor="password"
                className="form-label"
            >
              Password
            </label>
            <input
                id="password"
                type="password"
                required
                minLength={mode === 'register' ? 6 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="input-field"
            />
          </div>

          {error && (
              <div className="alert-error">
                {error}
              </div>
          )}

          <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5"
          >
            {loading
                ? 'Processing...'
                : mode === 'login'
                    ? 'Log in'
                    : 'Create account'}
          </button>
        </form>
      </div>
  )
}