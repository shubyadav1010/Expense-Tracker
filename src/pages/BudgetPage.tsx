import { useMemo, useState, type FormEvent } from 'react'
import { useApp } from '../contexts/AppContext'
import { Button, Card, Input, PageHeader, Select } from '../components/ui'
import {
  budgetProgress,
  currentMonthKey,
  formatCurrency,
  getCategoryBudgets,
  getMonthlyBudget,
  monthRange,
} from '../lib/utils'

export function BudgetPage() {
  const { user, budgets, categories, transactions, upsertBudget, updateProfile } = useApp()
  const currency = user?.currency ?? 'INR'
  const month = currentMonthKey()
  const thisMonth = monthRange(transactions)
  const expenses = thisMonth.filter((t) => t.type === 'expense')
  const monthly = getMonthlyBudget(budgets) || user?.monthlyBudget || 0
  const spent = expenses.reduce((s, t) => s + t.amount, 0)
  const progress = budgetProgress(spent, monthly)

  const [monthlyAmount, setMonthlyAmount] = useState(String(monthly || 25000))
  const [categoryId, setCategoryId] = useState(categories.find((c) => c.type !== 'income')?.id ?? '')
  const [categoryAmount, setCategoryAmount] = useState('5000')

  const categoryBudgets = getCategoryBudgets(budgets, month)
  const expenseCats = useMemo(
    () => categories.filter((c) => c.type === 'expense' || c.type === 'both'),
    [categories],
  )

  async function saveMonthly(e: FormEvent) {
    e.preventDefault()
    const amount = Number(monthlyAmount)
    if (!amount || amount <= 0) return
    await upsertBudget({ type: 'monthly', amount, month })
    await updateProfile({ monthlyBudget: amount })
  }

  async function saveCategory(e: FormEvent) {
    e.preventDefault()
    const amount = Number(categoryAmount)
    if (!amount || amount <= 0 || !categoryId) return
    await upsertBudget({ type: 'category', categoryId, amount, month })
    setCategoryAmount('5000')
  }

  return (
    <div>
      <PageHeader
        title="Budget"
        subtitle={`Plan for ${month}. Alerts fire at 80%, 90%, and 100%.`}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="animate-fade-up">
          <h2 className="font-display text-xl font-semibold">Monthly budget</h2>
          <form onSubmit={saveMonthly} className="mt-4 flex gap-3">
            <Input
              label="Amount"
              type="number"
              value={monthlyAmount}
              onChange={(e) => setMonthlyAmount(e.target.value)}
              className="flex-1"
            />
            <div className="flex items-end">
              <Button type="submit">Save</Button>
            </div>
          </form>

          <div className="mt-6">
            <div className="mb-2 flex justify-between text-sm">
              <span>Spent {formatCurrency(spent, currency)}</span>
              <span>Limit {formatCurrency(monthly, currency)}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-[var(--color-paper-2)]">
              <div
                className={`h-full rounded-full transition-all ${
                  progress.status === 'ok'
                    ? 'bg-[var(--color-leaf)]'
                    : progress.status === 'warn'
                      ? 'bg-[var(--color-amber)]'
                      : 'bg-[var(--color-coral)]'
                }`}
                style={{ width: `${Math.min(progress.percent, 100)}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
              Remaining {formatCurrency(progress.remaining, currency)} · {progress.percent}% used
            </p>
          </div>
        </Card>

        <Card className="animate-fade-up stagger-1">
          <h2 className="font-display text-xl font-semibold">Category budget</h2>
          <form onSubmit={saveCategory} className="mt-4 space-y-3">
            <Select
              label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {expenseCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Input
              label="Amount / month"
              type="number"
              value={categoryAmount}
              onChange={(e) => setCategoryAmount(e.target.value)}
            />
            <Button type="submit" className="w-full">
              Save category budget
            </Button>
          </form>
        </Card>
      </div>

      <Card className="mt-4 animate-fade-up stagger-2">
        <h2 className="font-display text-xl font-semibold">Category progress</h2>
        <ul className="mt-4 space-y-4">
          {categoryBudgets.length === 0 && (
            <li className="text-sm text-[var(--color-ink-muted)]">
              No category budgets yet. Example: Food ₹5,000 / month.
            </li>
          )}
          {categoryBudgets.map((b) => {
            const cat = categories.find((c) => c.id === b.categoryId)
            const catSpent = expenses
              .filter((t) => t.categoryId === b.categoryId)
              .reduce((s, t) => s + t.amount, 0)
            const p = budgetProgress(catSpent, b.amount)
            return (
              <li key={b.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{cat?.name ?? 'Category'}</span>
                  <span className="text-[var(--color-ink-muted)]">
                    {formatCurrency(catSpent, currency)} / {formatCurrency(b.amount, currency)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--color-paper-2)]">
                  <div
                    className={`h-full rounded-full ${
                      p.status === 'ok'
                        ? 'bg-[var(--color-leaf)]'
                        : p.status === 'warn'
                          ? 'bg-[var(--color-amber)]'
                          : 'bg-[var(--color-coral)]'
                    }`}
                    style={{ width: `${Math.min(p.percent, 100)}%` }}
                  />
                </div>
                {(p.status === 'warn' || p.status === 'danger' || p.status === 'over') && (
                  <p className="mt-1 text-xs text-[var(--color-coral)]">
                    {p.status === 'over'
                      ? `Over budget (${p.percent}%)`
                      : `${p.percent}% of budget used`}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}
