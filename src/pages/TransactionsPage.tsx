import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Pencil, Trash2 } from 'lucide-react'
import { useApp } from '../contexts/AppContext'
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  TextArea,
} from '../components/ui'
import { filterTransactions, formatCurrency } from '../lib/utils'
import { PAYMENT_METHODS, type PaymentMethod, type Transaction, type TransactionType } from '../types'

export function TransactionsPage() {
  const { transactions, categories, user, deleteTransaction } = useApp()
  const currency = user?.currency ?? 'INR'
  const [query, setQuery] = useState('')
  const [type, setType] = useState<'all' | TransactionType>('all')
  const [categoryId, setCategoryId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'all' | PaymentMethod>('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, {
        query,
        type,
        categoryId: categoryId || undefined,
        paymentMethod,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        minAmount: minAmount ? Number(minAmount) : undefined,
        maxAmount: maxAmount ? Number(maxAmount) : undefined,
      }),
    [transactions, query, type, categoryId, paymentMethod, startDate, endDate, minAmount, maxAmount],
  )

  return (
    <div>
      <PageHeader
        title="Transactions"
        subtitle="Search and filter every income and expense."
        action={
          <Link to="/transactions/new">
            <Button>Add new</Button>
          </Link>
        }
      />

      <Card className="mb-5 animate-fade-up">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Input
            label="Search"
            placeholder="Lunch, rent, salary…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Select label="Type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="all">All</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </Select>
          <Select
            label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            label="Payment"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
          >
            <option value="all">All methods</option>
            {PAYMENT_METHODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
          <Input label="From" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Input label="To" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          <Input
            label="Min amount"
            type="number"
            value={minAmount}
            onChange={(e) => setMinAmount(e.target.value)}
          />
          <Input
            label="Max amount"
            type="number"
            value={maxAmount}
            onChange={(e) => setMaxAmount(e.target.value)}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState title="No matches" body="Try clearing filters or add your first transaction." />
      ) : (
        <Card className="animate-fade-up stagger-1 overflow-hidden p-0">
          <ul className="divide-y divide-[var(--color-line)]">
            {filtered.map((t) => {
              const cat = categories.find((c) => c.id === t.categoryId)
              return (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3.5">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-white"
                    style={{ background: cat?.color ?? '#6C757D' }}
                  >
                    {cat?.name?.slice(0, 1) ?? '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{t.description || cat?.name}</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {cat?.name} ·{' '}
                      {PAYMENT_METHODS.find((p) => p.value === t.paymentMethod)?.label} ·{' '}
                      {format(parseISO(t.date), 'dd MMM yyyy')}
                    </p>
                  </div>
                  <p
                    className={`shrink-0 font-semibold ${
                      t.type === 'income' ? 'text-[var(--color-leaf)]' : ''
                    }`}
                  >
                    {t.type === 'income' ? '+' : '−'}
                    {formatCurrency(t.amount, currency)}
                  </p>
                  <Link
                    to={`/transactions/${t.id}/edit`}
                    className="rounded-lg p-2 text-[var(--color-ink-muted)] hover:bg-[var(--color-paper)]"
                  >
                    <Pencil size={16} />
                  </Link>
                  <button
                    className="rounded-lg p-2 text-[var(--color-ink-muted)] hover:bg-red-50 hover:text-[var(--color-coral)]"
                    onClick={() => {
                      if (confirm('Delete this transaction?')) deleteTransaction(t.id)
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>
      )}
    </div>
  )
}

export function TransactionFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, categories, transactions, addTransaction, updateTransaction } = useApp()
  const editing = transactions.find((t) => t.id === id)

  const [type, setType] = useState<TransactionType>(editing?.type ?? 'expense')
  const [amount, setAmount] = useState(editing?.amount?.toString() ?? '')
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? '')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    editing?.paymentMethod ?? 'upi',
  )
  const [description, setDescription] = useState(editing?.description ?? '')
  const [date, setDate] = useState(editing?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const filteredCats = categories.filter((c) => c.type === type || c.type === 'both')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!user) return
    const value = Number(amount)
    if (!value || value <= 0) {
      setError('Enter a valid amount.')
      return
    }
    const cat = categoryId || filteredCats[0]?.id
    if (!cat) {
      setError('Create a category first.')
      return
    }
    setBusy(true)
    try {
      const payload: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: user.uid,
        type,
        amount: value,
        categoryId: cat,
        paymentMethod,
        description: description.trim() || filteredCats.find((c) => c.id === cat)?.name || type,
        date: new Date(date).toISOString(),
      }
      if (editing) await updateTransaction(editing.id, payload)
      else await addTransaction(payload)
      navigate('/transactions')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title={editing ? 'Edit transaction' : 'Add transaction'}
        subtitle="₹500 → Food → UPI → today"
      />
      <Card className="animate-fade-up">
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--color-paper)] p-1">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t)
                  setCategoryId('')
                }}
                className={`rounded-lg py-2 text-sm font-semibold capitalize transition ${
                  type === t ? 'bg-white text-[var(--color-ink)] shadow-sm' : 'text-[var(--color-ink-muted)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <Input
            label="Amount"
            type="number"
            min="1"
            step="1"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="500"
          />
          <Select
            label="Category"
            value={categoryId || filteredCats[0]?.id || ''}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {filteredCats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            label="Payment method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
          >
            {PAYMENT_METHODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
          <Input label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          <TextArea
            label="Description / notes"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Lunch with friends"
          />
          {error && <p className="text-sm text-[var(--color-coral)]">{error}</p>}
          <div className="flex gap-3">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
