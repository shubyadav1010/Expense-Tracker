import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  orderBy,
} from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from './firebase'
import { localDb } from './localDb'
import type { Budget, Category, Transaction, UserProfile } from '../types'
import { DEFAULT_CATEGORIES } from '../types'
import { currentMonthKey, uid } from './utils'

async function seedUser(userId: string, name: string, email: string): Promise<UserProfile> {
  if (!db) throw new Error('Firestore not configured')
  const firestore = db
  const profile: UserProfile = {
    uid: userId,
    name,
    email,
    currency: 'INR',
    monthlyBudget: 25000,
    createdAt: new Date().toISOString(),
  }
  await setDoc(doc(firestore, 'users', userId), profile)
  const cats = DEFAULT_CATEGORIES.map((c) => ({
    ...c,
    id: uid(),
    userId,
  }))
  await Promise.all(cats.map((c) => setDoc(doc(firestore, 'categories', c.id), c)))
  const budget: Budget = {
    id: uid(),
    userId,
    type: 'monthly',
    amount: 25000,
    month: currentMonthKey(),
  }
  await setDoc(doc(firestore, 'budgets', budget.id), budget)
  return profile
}

export const dataService = {
  mode: isFirebaseConfigured ? ('cloud' as const) : ('local' as const),

  async getCurrentUser(): Promise<UserProfile | null> {
    if (!isFirebaseConfigured) {
      const sid = localDb.getSessionUid()
      return sid ? localDb.getProfile(sid) : null
    }
    return new Promise((resolve) => {
      if (!auth) return resolve(null)
      const unsub = onAuthStateChanged(auth, async (user) => {
        unsub()
        if (!user || !db) return resolve(null)
        const snap = await getDoc(doc(db, 'users', user.uid))
        if (snap.exists()) resolve(snap.data() as UserProfile)
        else {
          const profile = await seedUser(
            user.uid,
            user.displayName ?? 'User',
            user.email ?? '',
          )
          resolve(profile)
        }
      })
    })
  },

  subscribeAuth(cb: (profile: UserProfile | null) => void): () => void {
    if (!isFirebaseConfigured) {
      const sid = localDb.getSessionUid()
      cb(sid ? localDb.getProfile(sid) : null)
      return () => {}
    }
    if (!auth || !db) {
      cb(null)
      return () => {}
    }
    return onAuthStateChanged(auth, async (user: User | null) => {
      if (!user || !db) {
        cb(null)
        return
      }
      const snap = await getDoc(doc(db, 'users', user.uid))
      if (snap.exists()) cb(snap.data() as UserProfile)
      else {
        const profile = await seedUser(user.uid, user.displayName ?? 'User', user.email ?? '')
        cb(profile)
      }
    })
  },

  async signUp(name: string, email: string, password: string): Promise<UserProfile> {
    if (!isFirebaseConfigured) return localDb.signUp(name, email, password)
    if (!auth) throw new Error('Auth not ready')
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(cred.user, { displayName: name })
    return seedUser(cred.user.uid, name, email)
  },

  async login(email: string, password: string): Promise<UserProfile> {
    if (!isFirebaseConfigured) return localDb.login(email, password)
    if (!auth) throw new Error('Auth not ready')
    const cred = await signInWithEmailAndPassword(auth, email, password)
    const snap = await getDoc(doc(db!, 'users', cred.user.uid))
    if (snap.exists()) return snap.data() as UserProfile
    return seedUser(cred.user.uid, cred.user.displayName ?? 'User', email)
  },

  async loginWithGoogle(): Promise<UserProfile> {
    if (!isFirebaseConfigured) {
      throw new Error('Google Sign-In requires Firebase. Add your Firebase config to .env.local')
    }
    if (!auth) throw new Error('Auth not ready')
    const provider = new GoogleAuthProvider()
    const cred = await signInWithPopup(auth, provider)
    const snap = await getDoc(doc(db!, 'users', cred.user.uid))
    if (snap.exists()) return snap.data() as UserProfile
    return seedUser(
      cred.user.uid,
      cred.user.displayName ?? 'User',
      cred.user.email ?? '',
    )
  },

  async logout(): Promise<void> {
    if (!isFirebaseConfigured) {
      localDb.logout()
      return
    }
    if (auth) await signOut(auth)
  },

  async resetPassword(email: string): Promise<void> {
    if (!isFirebaseConfigured) {
      throw new Error('Password reset requires Firebase email auth. Configure Firebase in .env.local')
    }
    if (!auth) throw new Error('Auth not ready')
    await sendPasswordResetEmail(auth, email)
  },

  async updateProfile(userId: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    if (!isFirebaseConfigured) return localDb.updateProfile(userId, patch)
    await updateDoc(doc(db!, 'users', userId), patch)
    const snap = await getDoc(doc(db!, 'users', userId))
    return snap.data() as UserProfile
  },

  async listCategories(userId: string): Promise<Category[]> {
    if (!isFirebaseConfigured) return localDb.listCategories(userId)
    const q = query(collection(db!, 'categories'), where('userId', '==', userId))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as Category)
  },

  async addCategory(cat: Omit<Category, 'id'>): Promise<Category> {
    if (!isFirebaseConfigured) return localDb.addCategory(cat)
    const full = { ...cat, id: uid() }
    await setDoc(doc(db!, 'categories', full.id), full)
    return full
  },

  async updateCategory(id: string, patch: Partial<Category>): Promise<Category> {
    if (!isFirebaseConfigured) return localDb.updateCategory(id, patch)
    await updateDoc(doc(db!, 'categories', id), patch)
    const snap = await getDoc(doc(db!, 'categories', id))
    return snap.data() as Category
  },

  async deleteCategory(id: string): Promise<void> {
    if (!isFirebaseConfigured) return localDb.deleteCategory(id)
    await deleteDoc(doc(db!, 'categories', id))
  },

  async listTransactions(userId: string): Promise<Transaction[]> {
    if (!isFirebaseConfigured) return localDb.listTransactions(userId)
    const q = query(
      collection(db!, 'transactions'),
      where('userId', '==', userId),
      orderBy('date', 'desc'),
    )
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as Transaction)
  },

  async addTransaction(
    t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<Transaction> {
    if (!isFirebaseConfigured) return localDb.addTransaction(t)
    const now = new Date().toISOString()
    const full: Transaction = { ...t, id: uid(), createdAt: now, updatedAt: now }
    await setDoc(doc(db!, 'transactions', full.id), full)
    return full
  },

  async updateTransaction(id: string, patch: Partial<Transaction>): Promise<Transaction> {
    if (!isFirebaseConfigured) return localDb.updateTransaction(id, patch)
    await updateDoc(doc(db!, 'transactions', id), {
      ...patch,
      updatedAt: new Date().toISOString(),
    })
    const snap = await getDoc(doc(db!, 'transactions', id))
    return snap.data() as Transaction
  },

  async deleteTransaction(id: string): Promise<void> {
    if (!isFirebaseConfigured) return localDb.deleteTransaction(id)
    await deleteDoc(doc(db!, 'transactions', id))
  },

  async listBudgets(userId: string): Promise<Budget[]> {
    if (!isFirebaseConfigured) return localDb.listBudgets(userId)
    const q = query(collection(db!, 'budgets'), where('userId', '==', userId))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as Budget)
  },

  async upsertBudget(budget: Omit<Budget, 'id'> & { id?: string }): Promise<Budget> {
    if (!isFirebaseConfigured) return localDb.upsertBudget(budget)
    const existing = (await this.listBudgets(budget.userId)).find(
      (b) =>
        b.type === budget.type &&
        b.month === budget.month &&
        (budget.type !== 'category' || b.categoryId === budget.categoryId),
    )
    if (existing) {
      await updateDoc(doc(db!, 'budgets', existing.id), { amount: budget.amount })
      return { ...existing, amount: budget.amount }
    }
    const full: Budget = { ...budget, id: budget.id ?? uid() }
    await setDoc(doc(db!, 'budgets', full.id), full)
    return full
  },

  async deleteBudget(id: string): Promise<void> {
    if (!isFirebaseConfigured) return localDb.deleteBudget(id)
    await deleteDoc(doc(db!, 'budgets', id))
  },
}
