import { useState } from 'react'

interface LoginProps {
  onSignIn: (email: string, password: string) => Promise<void>
}

export function Login({ onSignIn }: LoginProps) {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onSignIn(email, password)
    } catch (err) {
      setError((err as Error).message ?? 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#ffffff' }}>
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-xs">
          <div className="mb-10">
            <div className="display" style={{ fontSize: 56 }}>
              SENTRY<span style={{ color: 'var(--gold)' }}>.</span>
            </div>
            <div className="section-label mt-2">Hyke Task Manager</div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <p className="text-xs font-bold" style={{ color: '#dc2626' }}>{error}</p>}

            <button
              type="submit"
              className="btn-dark w-full justify-center display"
              style={{ height: 48, fontSize: 20 }}
              disabled={loading}
            >
              {loading ? 'SIGNING IN…' : 'SIGN IN'}
            </button>
          </form>
        </div>
      </div>
      <div style={{ height: 'calc(14px + env(safe-area-inset-bottom))', background: '#000' }} />
    </div>
  )
}
