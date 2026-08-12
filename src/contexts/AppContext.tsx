import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { dataService } from '../lib/dataService'
import type { Budget, Category, Transaction, UserProfile } from '../types'

interface AppState {
  user: UserProfile | null
  loading: boolean
  categories: Category[]
  transactions: Transaction[]
  budgets: Budget[]
  mode: 'cloud' | 'local'
  refresh: () => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>
  addTransaction: (
    t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>
  updateTransaction: (id: string, patch: Partial<Transaction>) => Promise<void>
  deleteTransaction: (id: string) => Promise<void>
  addCategory: (c: Omit<Category, 'id' | 'userId'>) => Promise<void>
  updateCategory: (id: string, patch: Partial<Category>) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  upsertBudget: (b: Omit<Budget, 'id' | 'userId'> & { id?: string }) => Promise<void>
  deleteBudget: (id: string) => Promise<void>
}

const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<Category[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])

  const loadData = useCallback(async (uid: string) => {
    const [cats, txs, buds] = await Promise.all([
      dataService.listCategories(uid),
      dataService.listTransactions(uid),
      dataService.listBudgets(uid),
    ])
    setCategories(cats)
    setTransactions(txs)
    setBudgets(buds)
  }, [])

  const refresh = useCallback(async () => {
    if (!user) return
    await loadData(user.uid)
  }, [user, loadData])

  useEffect(() => {
    if (dataService.mode === 'local') {
      dataService.getCurrentUser().then(async (profile) => {
        setUser(profile)
        if (profile) await loadData(profile.uid)
        setLoading(false)
      })
      return
    }
    const unsub = dataService.subscribeAuth(async (profile) => {
      setUser(profile)
      if (profile) await loadData(profile.uid)
      else {
        setCategories([])
        setTransactions([])
        setBudgets([])
      }
      setLoading(false)
    })
    return unsub
  }, [loadData])

  const value = useMemo<AppState>(
    () => ({
      user,
      loading,
      categories,
      transactions,
      budgets,
      mode: dataService.mode,
      refresh,
      async signUp(name, email, password) {
        const profile = await dataService.signUp(name, email, password)
        setUser(profile)
        await loadData(profile.uid)
      },
      async login(email, password) {
        const profile = await dataService.login(email, password)
        setUser(profile)
        await loadData(profile.uid)
      },
      async loginWithGoogle() {
        const profile = await dataService.loginWithGoogle()
        setUser(profile)
        await loadData(profile.uid)
      },
      async logout() {
        await dataService.logout()
        setUser(null)
        setCategories([])
        setTransactions([])
        setBudgets([])
      },
      async resetPassword(email) {
        await dataService.resetPassword(email)
      },
      async updateProfile(patch) {
        if (!user) return
        const updated = await dataService.updateProfile(user.uid, patch)
        setUser(updated)
      },
      async addTransaction(t) {
        const full = await dataService.addTransaction(t)
        setTransactions((prev) => [full, ...prev])
      },
      async updateTransaction(id, patch) {
        const full = await dataService.updateTransaction(id, patch)
        setTransactions((prev) => prev.map((x) => (x.id === id ? full : x)))
      },
      async deleteTransaction(id) {
        await dataService.deleteTransaction(id)
        setTransactions((prev) => prev.filter((x) => x.id !== id))
      },
      async addCategory(c) {
        if (!user) return
        const full = await dataService.addCategory({ ...c, userId: user.uid })
        setCategories((prev) => [...prev, full])
      },
      async updateCategory(id, patch) {
        const full = await dataService.updateCategory(id, patch)
        setCategories((prev) => prev.map((x) => (x.id === id ? full : x)))
      },
      async deleteCategory(id) {
        await dataService.deleteCategory(id)
        setCategories((prev) => prev.filter((x) => x.id !== id))
      },
      async upsertBudget(b) {
        if (!user) return
        const full = await dataService.upsertBudget({ ...b, userId: user.uid })
        setBudgets((prev) => {
          const without = prev.filter(
            (x) =>
              !(
                x.type === full.type &&
                x.month === full.month &&
                (full.type !== 'category' || x.categoryId === full.categoryId)
              ),
          )
          return [...without, full]
        })
      },
      async deleteBudget(id) {
        await dataService.deleteBudget(id)
        setBudgets((prev) => prev.filter((x) => x.id !== id))
      },
    }),
    [user, loading, categories, transactions, budgets, refresh, loadData],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
