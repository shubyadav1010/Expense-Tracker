import {
  endOfMonth,
  endOfWeek,
  format,
  isWithinInterval,
  parseISO,
  startOfMonth,
  startOfWeek,
  startOfDay,
  endOfDay,
  subMonths,
} from 'date-fns'
import type { Transaction, TransactionFilters, Budget, Category } from '../types'

export function uid(): string {
  return crypto.randomUUID()
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function currentMonthKey(date = new Date()): string {
  return format(date, 'yyyy-MM')
}

export function filterTransactions(
  items: Transaction[],
  filters: TransactionFilters,
): Transaction[] {
  return items.filter((t) => {
    if (filters.type && filters.type !== 'all' && t.type !== filters.type) return false
    if (filters.categoryId && t.categoryId !== filters.categoryId) return false
    if (filters.paymentMethod && filters.paymentMethod !== 'all' && t.paymentMethod !== filters.paymentMethod)
      return false
    if (filters.minAmount != null && t.amount < filters.minAmount) return false
    if (filters.maxAmount != null && t.amount > filters.maxAmount) return false
    if (filters.startDate && t.date < filters.startDate) return false
    if (filters.endDate && t.date > filters.endDate) return false
    if (filters.query) {
      const q = filters.query.toLowerCase()
      if (!t.description.toLowerCase().includes(q)) return false
    }
    return true
  })
}

export function sumByType(items: Transaction[], type: 'expense' | 'income'): number {
  return items.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0)
}

export function inRange(items: Transaction[], start: Date, end: Date): Transaction[] {
  return items.filter((t) => {
    const d = parseISO(t.date)
    return isWithinInterval(d, { start, end })
  })
}

export function todayRange(items: Transaction[]): Transaction[] {
  const now = new Date()
  return inRange(items, startOfDay(now), endOfDay(now))
}

export function weekRange(items: Transaction[]): Transaction[] {
  const now = new Date()
  return inRange(items, startOfWeek(now, { weekStartsOn: 1 }), endOfWeek(now, { weekStartsOn: 1 }))
}

export function monthRange(items: Transaction[], date = new Date()): Transaction[] {
  return inRange(items, startOfMonth(date), endOfMonth(date))
}

export function spendingByCategory(
  items: Transaction[],
  categories: Category[],
): { name: string; value: number; color: string }[] {
  const expenses = items.filter((t) => t.type === 'expense')
  const map = new Map<string, number>()
  for (const t of expenses) {
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount)
  }
  return [...map.entries()]
    .map(([id, value]) => {
      const cat = categories.find((c) => c.id === id)
      return {
        name: cat?.name ?? 'Unknown',
        value,
        color: cat?.color ?? '#6C757D',
      }
    })
    .sort((a, b) => b.value - a.value)
}

export function monthlySpendingTrend(
  items: Transaction[],
  months = 6,
): { month: string; expenses: number; income: number }[] {
  const result = []
  const now = new Date()
  for (let i = months - 1; i >= 0; i--) {
    const d = subMonths(now, i)
    const monthItems = monthRange(items, d)
    result.push({
      month: format(d, 'MMM'),
      expenses: sumByType(monthItems, 'expense'),
      income: sumByType(monthItems, 'income'),
    })
  }
  return result
}

export function budgetProgress(spent: number, budget: number): {
  percent: number
  remaining: number
  status: 'ok' | 'warn' | 'danger' | 'over'
} {
  if (budget <= 0) return { percent: 0, remaining: 0, status: 'ok' }
  const percent = Math.round((spent / budget) * 100)
  const remaining = budget - spent
  if (percent >= 100) return { percent, remaining, status: 'over' }
  if (percent >= 90) return { percent, remaining, status: 'danger' }
  if (percent >= 80) return { percent, remaining, status: 'warn' }
  return { percent, remaining, status: 'ok' }
}

export function getMonthlyBudget(budgets: Budget[], month = currentMonthKey()): number {
  return budgets.find((b) => b.type === 'monthly' && b.month === month)?.amount ?? 0
}

export function getCategoryBudgets(budgets: Budget[], month = currentMonthKey()): Budget[] {
  return budgets.filter((b) => b.type === 'category' && b.month === month)
}

export function insightLines(
  thisMonth: Transaction[],
  lastMonth: Transaction[],
  categories: Category[],
): string[] {
  const insights: string[] = []
  const thisExp = sumByType(thisMonth, 'expense')
  const lastExp = sumByType(lastMonth, 'expense')
  if (lastExp > 0) {
    const delta = Math.round(((thisExp - lastExp) / lastExp) * 100)
    if (delta > 0) insights.push(`Your spending increased by ${delta}% compared with last month.`)
    else if (delta < 0) insights.push(`Your spending decreased by ${Math.abs(delta)}% compared with last month.`)
    else insights.push('Your spending is about the same as last month.')
  }
  const top = spendingByCategory(thisMonth, categories)[0]
  if (top) insights.push(`${top.name} is your highest spending category this month.`)
  const days = new Date().getDate()
  if (days > 0 && thisExp > 0) {
    const projected = Math.round((thisExp / days) * 30)
    insights.push(`At your current rate, you may spend about ${formatCurrency(projected)} this month.`)
  }
  return insights
}
