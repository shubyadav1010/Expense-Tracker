import type { Budget, Category, Transaction, UserProfile } from '../types'
import { DEFAULT_CATEGORIES } from '../types'
import { uid } from './utils'

const KEY = 'ledger_local_v1'

interface LocalStore {
  users: Record<string, { password: string; profile: UserProfile }>
  sessionUid: string | null
  categories: Category[]
  transactions: Transaction[]
  budgets: Budget[]
}

function empty(): LocalStore {
  return {
    users: {},
    sessionUid: null,
    categories: [],
    transactions: [],
    budgets: [],
  }
}

function read(): LocalStore {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty()
    return { ...empty(), ...JSON.parse(raw) }
  } catch {
    return empty()
  }
}

function write(store: LocalStore) {
  localStorage.setItem(KEY, JSON.stringify(store))
}

export const localDb = {
  getSessionUid(): string | null {
    return read().sessionUid
  },

  setSession(uid: string | null) {
    const s = read()
    s.sessionUid = uid
    write(s)
  },

  signUp(name: string, email: string, password: string): UserProfile {
    const s = read()
    const existing = Object.values(s.users).find((u) => u.profile.email === email.toLowerCase())
    if (existing) throw new Error('An account with this email already exists.')
    const profile: UserProfile = {
      uid: uid(),
      name,
      email: email.toLowerCase(),
      currency: 'INR',
      monthlyBudget: 25000,
      createdAt: new Date().toISOString(),
    }
    s.users[profile.uid] = { password, profile }
    s.sessionUid = profile.uid
    const cats: Category[] = DEFAULT_CATEGORIES.map((c) => ({
      ...c,
      id: uid(),
      userId: profile.uid,
    }))
    s.categories.push(...cats)
    s.budgets.push({
      id: uid(),
      userId: profile.uid,
      type: 'monthly',
      amount: 25000,
      month: new Date().toISOString().slice(0, 7),
    })
    write(s)
    return profile
  },

  login(email: string, password: string): UserProfile {
    const s = read()
    const entry = Object.values(s.users).find((u) => u.profile.email === email.toLowerCase())
    if (!entry || entry.password !== password) throw new Error('Invalid email or password.')
    s.sessionUid = entry.profile.uid
    write(s)
    return entry.profile
  },

  logout() {
    this.setSession(null)
  },

  getProfile(userId: string): UserProfile | null {
    return read().users[userId]?.profile ?? null
  },

  updateProfile(userId: string, patch: Partial<UserProfile>): UserProfile {
    const s = read()
    const entry = s.users[userId]
    if (!entry) throw new Error('User not found.')
    entry.profile = { ...entry.profile, ...patch, uid: userId }
    write(s)
    return entry.profile
  },

  listCategories(userId: string): Category[] {
    return read().categories.filter((c) => c.userId === userId)
  },

  addCategory(cat: Omit<Category, 'id'>): Category {
    const s = read()
    const full = { ...cat, id: uid() }
    s.categories.push(full)
    write(s)
    return full
  },

  updateCategory(id: string, patch: Partial<Category>): Category {
    const s = read()
    const i = s.categories.findIndex((c) => c.id === id)
    if (i < 0) throw new Error('Category not found.')
    s.categories[i] = { ...s.categories[i], ...patch, id }
    write(s)
    return s.categories[i]
  },

  deleteCategory(id: string) {
    const s = read()
    s.categories = s.categories.filter((c) => c.id !== id)
    write(s)
  },

  listTransactions(userId: string): Transaction[] {
    return read()
      .transactions.filter((t) => t.userId === userId)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  },

  addTransaction(t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Transaction {
    const s = read()
    const now = new Date().toISOString()
    const full: Transaction = { ...t, id: uid(), createdAt: now, updatedAt: now }
    s.transactions.push(full)
    write(s)
    return full
  },

  updateTransaction(id: string, patch: Partial<Transaction>): Transaction {
    const s = read()
    const i = s.transactions.findIndex((t) => t.id === id)
    if (i < 0) throw new Error('Transaction not found.')
    s.transactions[i] = {
      ...s.transactions[i],
      ...patch,
      id,
      updatedAt: new Date().toISOString(),
    }
    write(s)
    return s.transactions[i]
  },

  deleteTransaction(id: string) {
    const s = read()
    s.transactions = s.transactions.filter((t) => t.id !== id)
    write(s)
  },

  listBudgets(userId: string): Budget[] {
    return read().budgets.filter((b) => b.userId === userId)
  },

  upsertBudget(budget: Omit<Budget, 'id'> & { id?: string }): Budget {
    const s = read()
    const existing = s.budgets.find(
      (b) =>
        b.userId === budget.userId &&
        b.type === budget.type &&
        b.month === budget.month &&
        (budget.type !== 'category' || b.categoryId === budget.categoryId),
    )
    if (existing) {
      existing.amount = budget.amount
      if (budget.categoryId) existing.categoryId = budget.categoryId
      write(s)
      return existing
    }
    const full: Budget = { ...budget, id: budget.id ?? uid() }
    s.budgets.push(full)
    write(s)
    return full
  },

  deleteBudget(id: string) {
    const s = read()
    s.budgets = s.budgets.filter((b) => b.id !== id)
    write(s)
  },
}
