import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { Button, Input } from '../components/ui'

export function LoginPage() {
  const { login, loginWithGoogle, mode } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your balance across every device."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
        />
        <Input
          label="Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />
        {error && <p className="text-sm text-[var(--color-coral)]">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      {mode === 'cloud' && (
        <Button
          variant="secondary"
          className="mt-3 w-full"
          onClick={async () => {
            setError('')
            try {
              await loginWithGoogle()
              navigate('/')
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Google sign-in failed')
            }
          }}
        >
          Continue with Google
        </Button>
      )}

      <div className="mt-5 flex justify-between text-sm text-[var(--color-ink-muted)]">
        <Link to="/forgot-password" className="hover:text-[var(--color-leaf)]">
          Forgot password?
        </Link>
        <Link to="/signup" className="hover:text-[var(--color-leaf)]">
          Create account
        </Link>
      </div>
    </AuthShell>
  )
}

export function SignUpPage() {
  const { signUp } = useApp()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setBusy(true)
    try {
      await signUp(name, email, password)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Create your Ledger" subtitle="Track income, expenses, and budgets in one place.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Input
          label="Confirm password"
          type="password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        {error && <p className="text-sm text-[var(--color-coral)]">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-[var(--color-ink-muted)]">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[var(--color-leaf)]">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const { resetPassword, mode } = useApp()
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      await resetPassword(email)
      setMessage('Password reset email sent. Check your inbox.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Reset password" subtitle="We'll email you a secure reset link.">
      {mode === 'local' && (
        <p className="mb-4 rounded-xl bg-[var(--color-leaf-soft)] px-3 py-2 text-sm text-[var(--color-leaf-dark)]">
          Local demo mode has no email delivery. Configure Firebase to enable password reset.
        </p>
      )}
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {error && <p className="text-sm text-[var(--color-coral)]">{error}</p>}
        {message && <p className="text-sm text-[var(--color-leaf)]">{message}</p>}
        <Button type="submit" className="w-full" disabled={busy || mode === 'local'}>
          Send reset link
        </Button>
      </form>
      <p className="mt-5 text-center text-sm">
        <Link to="/login" className="text-[var(--color-leaf)]">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  )
}

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-[var(--color-leaf-dark)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #2d8a68 0%, transparent 40%), radial-gradient(circle at 80% 80%, #0f3d2e 0%, transparent 45%)',
          }}
        />
        <div className="relative">
          <p className="font-display text-4xl font-semibold">Ledger</p>
          <p className="mt-2 max-w-sm text-white/75">
            Income, expenses, budgets, and insights — synced to your account.
          </p>
        </div>
        <div className="relative space-y-3">
          <p className="font-display text-2xl">Know where every rupee goes.</p>
          <p className="max-w-md text-sm text-white/70">
            Categories, payment methods, monthly budgets, and charts in one calm workspace.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md animate-fade-up rounded-3xl border border-[var(--color-line)] bg-white/80 p-8 shadow-sm backdrop-blur">
          <p className="mb-6 font-display text-2xl text-[var(--color-leaf)] lg:hidden">Ledger</p>
          <h1 className="font-display text-3xl font-semibold text-[var(--color-ink)]">{title}</h1>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)]">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  )
}
