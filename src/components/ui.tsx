import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

export function Button({
  variant = 'primary',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed'
  const variants = {
    primary: 'bg-[var(--color-leaf)] text-white hover:bg-[var(--color-leaf-dark)] shadow-sm',
    secondary:
      'bg-white/80 text-[var(--color-ink)] border border-[var(--color-line)] hover:bg-white',
    ghost: 'bg-transparent text-[var(--color-ink-muted)] hover:bg-white/60 hover:text-[var(--color-ink)]',
    danger: 'bg-[var(--color-coral)] text-white hover:opacity-90',
  }
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function Input({
  label,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-sm font-medium text-[var(--color-ink-muted)]">{label}</span>}
      <input
        className={`w-full rounded-xl border border-[var(--color-line)] bg-white/90 px-3.5 py-2.5 text-[var(--color-ink)] outline-none transition focus:border-[var(--color-leaf)] focus:ring-2 focus:ring-[var(--color-leaf-soft)] ${className}`}
        {...props}
      />
    </label>
  )
}

export function Select({
  label,
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-sm font-medium text-[var(--color-ink-muted)]">{label}</span>}
      <select
        className={`w-full rounded-xl border border-[var(--color-line)] bg-white/90 px-3.5 py-2.5 text-[var(--color-ink)] outline-none transition focus:border-[var(--color-leaf)] focus:ring-2 focus:ring-[var(--color-leaf-soft)] ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  )
}

export function TextArea({
  label,
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-sm font-medium text-[var(--color-ink-muted)]">{label}</span>}
      <textarea
        className={`w-full rounded-xl border border-[var(--color-line)] bg-white/90 px-3.5 py-2.5 text-[var(--color-ink)] outline-none transition focus:border-[var(--color-leaf)] focus:ring-2 focus:ring-[var(--color-leaf-soft)] ${className}`}
        {...props}
      />
    </label>
  )
}

export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-2xl border border-[var(--color-line)] bg-white/75 p-5 shadow-[0_1px_0_rgba(26,46,40,0.04)] backdrop-blur-sm ${className}`}
    >
      {children}
    </div>
  )
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--color-ink)]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-[var(--color-ink-muted)]">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Stat({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string
  value: string
  hint?: string
  tone?: 'default' | 'good' | 'bad' | 'warn'
}) {
  const tones = {
    default: 'text-[var(--color-ink)]',
    good: 'text-[var(--color-leaf)]',
    bad: 'text-[var(--color-coral)]',
    warn: 'text-[var(--color-amber)]',
  }
  return (
    <Card className="animate-fade-up">
      <p className="text-sm text-[var(--color-ink-muted)]">{label}</p>
      <p className={`mt-2 font-display text-2xl font-semibold ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-[var(--color-ink-muted)]">{hint}</p>}
    </Card>
  )
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--color-line)] bg-white/40 px-6 py-12 text-center">
      <p className="font-display text-xl text-[var(--color-ink)]">{title}</p>
      <p className="mt-2 text-sm text-[var(--color-ink-muted)]">{body}</p>
    </div>
  )
}
