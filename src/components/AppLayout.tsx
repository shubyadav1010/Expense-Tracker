import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ArrowLeftRight,
  Tags,
  PiggyBank,
  BarChart3,
  UserRound,
  LogOut,
  Plus,
  Cloud,
  HardDrive,
} from 'lucide-react'
import { useApp } from '../contexts/AppContext'
import { Button } from './ui'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/budget', label: 'Budget', icon: PiggyBank },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

export function AppLayout() {
  const { user, logout, mode } = useApp()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-[var(--color-line)] bg-white/70 backdrop-blur-md lg:border-b-0 lg:border-r lg:min-h-screen">
        <div className="flex items-center justify-between gap-3 px-5 py-5 lg:block">
          <div>
            <p className="font-display text-2xl font-semibold text-[var(--color-leaf)]">Ledger</p>
            <p className="text-xs text-[var(--color-ink-muted)]">Expense tracker</p>
          </div>
          <div className="hidden lg:mt-4 lg:flex lg:items-center lg:gap-1.5 lg:rounded-full lg:bg-[var(--color-leaf-soft)] lg:px-2.5 lg:py-1 lg:text-xs lg:text-[var(--color-leaf-dark)]">
            {mode === 'cloud' ? <Cloud size={12} /> : <HardDrive size={12} />}
            {mode === 'cloud' ? 'Cloud sync' : 'Local demo'}
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3 lg:pb-0">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[var(--color-leaf)] text-white'
                    : 'text-[var(--color-ink-muted)] hover:bg-white hover:text-[var(--color-ink)]'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto hidden border-t border-[var(--color-line)] p-4 lg:block">
          <p className="truncate text-sm font-medium">{user?.name}</p>
          <p className="truncate text-xs text-[var(--color-ink-muted)]">{user?.email}</p>
          <Button
            variant="ghost"
            className="mt-3 w-full justify-start px-2"
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
          >
            <LogOut size={16} /> Sign out
          </Button>
        </div>
      </aside>

      <main className="relative px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
        <button
          onClick={() => navigate('/transactions/new')}
          className="fixed bottom-6 right-6 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-leaf)] text-white shadow-lg transition hover:bg-[var(--color-leaf-dark)] lg:bottom-8 lg:right-8"
          aria-label="Add transaction"
        >
          <Plus size={24} />
        </button>
      </main>
    </div>
  )
}
