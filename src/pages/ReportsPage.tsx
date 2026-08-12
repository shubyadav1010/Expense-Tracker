import { useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts'
import {
  endOfYear,
  format,
  parseISO,
  startOfYear,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isWithinInterval,
  subMonths,
} from 'date-fns'
import { useApp } from '../contexts/AppContext'
import { Card, PageHeader, Select, Stat } from '../components/ui'
import {
  formatCurrency,
  insightLines,
  monthRange,
  spendingByCategory,
  sumByType,
} from '../lib/utils'
import { PAYMENT_METHODS } from '../types'

type Period = 'daily' | 'weekly' | 'monthly' | 'yearly'

export function ReportsPage() {
  const { user, transactions, categories } = useApp()
  const currency = user?.currency ?? 'INR'
  const [period, setPeriod] = useState<Period>('monthly')

  const thisMonth = monthRange(transactions)
  const lastMonth = monthRange(transactions, subMonths(new Date(), 1))
  const byCategory = spendingByCategory(thisMonth, categories)
  const insights = insightLines(thisMonth, lastMonth, categories)

  const paymentReport = useMemo(() => {
    return PAYMENT_METHODS.map((p) => ({
      name: p.label,
      value: thisMonth
        .filter((t) => t.type === 'expense' && t.paymentMethod === p.value)
        .reduce((s, t) => s + t.amount, 0),
    })).filter((x) => x.value > 0)
  }, [thisMonth])

  const chartData = useMemo(() => {
    const now = new Date()
    if (period === 'daily') {
      const days = eachDayOfInterval({
        start: startOfWeek(now, { weekStartsOn: 1 }),
        end: endOfWeek(now, { weekStartsOn: 1 }),
      })
      return days.map((d) => {
        const key = format(d, 'yyyy-MM-dd')
        const dayItems = transactions.filter((t) => t.date.slice(0, 10) === key)
        return {
          label: format(d, 'EEE'),
          expenses: sumByType(dayItems, 'expense'),
          income: sumByType(dayItems, 'income'),
        }
      })
    }
    if (period === 'weekly') {
      return Array.from({ length: 4 }, (_, i) => {
        const start = startOfWeek(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7), {
          weekStartsOn: 1,
        })
        const end = endOfWeek(start, { weekStartsOn: 1 })
        const items = transactions.filter((t) =>
          isWithinInterval(parseISO(t.date), { start, end }),
        )
        return {
          label: `W${4 - i}`,
          expenses: sumByType(items, 'expense'),
          income: sumByType(items, 'income'),
        }
      }).reverse()
    }
    if (period === 'yearly') {
      const start = startOfYear(now)
      const end = endOfYear(now)
      return Array.from({ length: 12 }, (_, i) => {
        const d = new Date(now.getFullYear(), i, 1)
        if (d < start || d > end) return null
        const items = monthRange(transactions, d)
        return {
          label: format(d, 'MMM'),
          expenses: sumByType(items, 'expense'),
          income: sumByType(items, 'income'),
        }
      }).filter(Boolean) as { label: string; expenses: number; income: number }[]
    }
    return Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(now, 5 - i)
      const items = monthRange(transactions, d)
      return {
        label: format(d, 'MMM'),
        expenses: sumByType(items, 'expense'),
        income: sumByType(items, 'income'),
      }
    })
  }, [period, transactions])

  const income = sumByType(thisMonth, 'income')
  const expenses = sumByType(thisMonth, 'expense')

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Daily to yearly views, plus category and payment insights."
        action={
          <Select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
            className="min-w-[160px]"
          >
            <option value="daily">Daily (this week)</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </Select>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Income" value={formatCurrency(income, currency)} tone="good" />
        <Stat label="Expenses" value={formatCurrency(expenses, currency)} />
        <Stat
          label="Net"
          value={formatCurrency(income - expenses, currency)}
          tone={income - expenses >= 0 ? 'good' : 'bad'}
        />
      </div>

      <Card className="mt-4 animate-fade-up min-h-[320px]">
        <h2 className="font-display text-xl font-semibold capitalize">{period} trend</h2>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#d0dbd4" />
              <XAxis dataKey="label" tick={{ fill: '#5c6f68', fontSize: 12 }} />
              <YAxis tick={{ fill: '#5c6f68', fontSize: 12 }} />
              <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0), currency)} />
              <Line type="monotone" dataKey="expenses" stroke="#1f6f54" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="income" stroke="#3d6b8a" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="animate-fade-up stagger-1">
          <h2 className="font-display text-xl font-semibold">Category report</h2>
          <ul className="mt-4 space-y-2">
            {byCategory.length === 0 && (
              <li className="text-sm text-[var(--color-ink-muted)]">No expense data this month.</li>
            )}
            {byCategory.map((c) => (
              <li key={c.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                  {c.name}
                </span>
                <span className="font-medium">{formatCurrency(c.value, currency)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="animate-fade-up stagger-2">
          <h2 className="font-display text-xl font-semibold">Payment methods</h2>
          <div className="mt-4 h-56">
            {paymentReport.length === 0 ? (
              <p className="text-sm text-[var(--color-ink-muted)]">No payment data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paymentReport} layout="vertical" margin={{ left: 24 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0), currency)} />
                  <Bar dataKey="value" fill="#1f6f54" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-4 animate-fade-up stagger-3">
        <h2 className="font-display text-xl font-semibold">Useful insights</h2>
        <ul className="mt-3 space-y-2">
          {insights.map((line) => (
            <li key={line} className="rounded-xl bg-[var(--color-paper)] px-3 py-2.5 text-sm">
              {line}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
