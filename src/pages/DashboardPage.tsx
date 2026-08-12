import { Link } from 'react-router-dom'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { format, parseISO, subMonths } from 'date-fns'
import { useApp } from '../contexts/AppContext'
import { Button, Card, EmptyState, PageHeader, Stat } from '../components/ui'
import {
  budgetProgress,
  formatCurrency,
  getMonthlyBudget,
  insightLines,
  monthRange,
  monthlySpendingTrend,
  spendingByCategory,
  sumByType,
  todayRange,
  weekRange,
} from '../lib/utils'
import { PAYMENT_METHODS } from '../types'

export function DashboardPage() {
  const { user, transactions, categories, budgets } = useApp()
  const currency = user?.currency ?? 'INR'
  const thisMonth = monthRange(transactions)
  const lastMonth = monthRange(transactions, subMonths(new Date(), 1))
  const today = todayRange(transactions)
  const week = weekRange(transactions)

  const income = sumByType(thisMonth, 'income')
  const expenses = sumByType(thisMonth, 'expense')
  const balance = income - expenses
  const monthlyBudget = getMonthlyBudget(budgets) || user?.monthlyBudget || 0
  const progress = budgetProgress(expenses, monthlyBudget)
  const byCategory = spendingByCategory(thisMonth, categories)
  const trend = monthlySpendingTrend(transactions, 6)
  const insights = insightLines(thisMonth, lastMonth, categories)
  const recent = transactions.slice(0, 6)

  const upiSpend = thisMonth
    .filter((t) => t.type === 'expense' && t.paymentMethod === 'upi')
    .reduce((s, t) => s + t.amount, 0)

  return (
    <div>
      <PageHeader
        title={`Hello, ${user?.name?.split(' ')[0] ?? 'there'}`}
        subtitle="Your money snapshot for this month."
        action={
          <Link to="/transactions/new">
            <Button>Add transaction</Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Balance"
          value={formatCurrency(balance, currency)}
          hint={`${formatCurrency(income, currency)} in − ${formatCurrency(expenses, currency)} out`}
          tone={balance >= 0 ? 'good' : 'bad'}
        />
        <Stat
          label="This month spent"
          value={formatCurrency(expenses, currency)}
          hint={`Today ${formatCurrency(sumByType(today, 'expense'), currency)} · Week ${formatCurrency(sumByType(week, 'expense'), currency)}`}
        />
        <Stat
          label="Remaining budget"
          value={formatCurrency(progress.remaining, currency)}
          hint={monthlyBudget ? `${progress.percent}% of ${formatCurrency(monthlyBudget, currency)}` : 'Set a monthly budget'}
          tone={
            progress.status === 'ok'
              ? 'good'
              : progress.status === 'warn'
                ? 'warn'
                : 'bad'
          }
        />
        <Stat
          label="Top category"
          value={byCategory[0]?.name ?? '—'}
          hint={
            byCategory[0]
              ? formatCurrency(byCategory[0].value, currency)
              : 'No expenses yet'
          }
        />
      </div>

      {(progress.status === 'warn' || progress.status === 'danger' || progress.status === 'over') && (
        <div
          className={`mt-4 animate-fade-up rounded-xl px-4 py-3 text-sm ${
            progress.status === 'warn'
              ? 'bg-amber-50 text-amber-900'
              : 'bg-red-50 text-red-900'
          }`}
        >
          {progress.status === 'over'
            ? `You've exceeded your monthly budget (${progress.percent}%).`
            : `Budget alert: you've used ${progress.percent}% of your monthly budget.`}
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="animate-fade-up stagger-1 min-h-[320px]">
          <h2 className="font-display text-xl font-semibold">Spending by category</h2>
          {byCategory.length === 0 ? (
            <EmptyState title="No expenses yet" body="Add a few expenses to see the breakdown." />
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byCategory}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {byCategory.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="animate-fade-up stagger-2 min-h-[320px]">
          <h2 className="font-display text-xl font-semibold">Monthly trend</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d0dbd4" />
                <XAxis dataKey="month" tick={{ fill: '#5c6f68', fontSize: 12 }} />
                <YAxis tick={{ fill: '#5c6f68', fontSize: 12 }} />
                <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0), currency)} />
                <Bar dataKey="expenses" fill="#1f6f54" radius={[6, 6, 0, 0]} />
                <Bar dataKey="income" fill="#3d6b8a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="animate-fade-up stagger-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Recent transactions</h2>
            <Link to="/transactions" className="text-sm text-[var(--color-leaf)]">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="Nothing here yet" body="Your latest income and expenses will show up here." />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {recent.map((t) => {
                const cat = categories.find((c) => c.id === t.categoryId)
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.description || cat?.name}</p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {cat?.name} · {PAYMENT_METHODS.find((p) => p.value === t.paymentMethod)?.label} ·{' '}
                        {format(parseISO(t.date), 'dd MMM yyyy')}
                      </p>
                    </div>
                    <p
                      className={`shrink-0 font-semibold ${
                        t.type === 'income' ? 'text-[var(--color-leaf)]' : 'text-[var(--color-ink)]'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '−'}
                      {formatCurrency(t.amount, currency)}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card className="animate-fade-up stagger-4">
          <h2 className="font-display text-xl font-semibold">Insights</h2>
          <ul className="mt-4 space-y-3">
            {insights.length === 0 && (
              <li className="text-sm text-[var(--color-ink-muted)]">
                Add more transactions to unlock spending insights.
              </li>
            )}
            {insights.map((line) => (
              <li
                key={line}
                className="rounded-xl bg-[var(--color-paper)] px-3 py-2.5 text-sm text-[var(--color-ink)]"
              >
                {line}
              </li>
            ))}
            <li className="rounded-xl bg-[var(--color-leaf-soft)] px-3 py-2.5 text-sm text-[var(--color-leaf-dark)]">
              UPI spending this month: {formatCurrency(upiSpend, currency)}
            </li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
