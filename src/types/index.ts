export type PaymentMethod =
  | 'cash'
  | 'upi'
  | 'credit_card'
  | 'debit_card'
  | 'bank_transfer'
  | 'wallet'

export type TransactionType = 'expense' | 'income'

export interface Category {
  id: string
  userId: string
  name: string
  icon: string
  color: string
  type: TransactionType | 'both'
  isDefault: boolean
}

export interface Transaction {
  id: string
  userId: string
  type: TransactionType
  amount: number
  categoryId: string
  paymentMethod: PaymentMethod
  description: string
  date: string
  receiptUrl?: string
  createdAt: string
  updatedAt: string
}

export interface Budget {
  id: string
  userId: string
  type: 'monthly' | 'weekly' | 'category'
  categoryId?: string
  amount: number
  month: string
}

export interface UserProfile {
  uid: string
  name: string
  email: string
  currency: string
  monthlyBudget: number
  photoURL?: string
  createdAt: string
}

export interface TransactionFilters {
  query?: string
  type?: TransactionType | 'all'
  categoryId?: string
  paymentMethod?: PaymentMethod | 'all'
  minAmount?: number
  maxAmount?: number
  startDate?: string
  endDate?: string
}

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'debit_card', label: 'Debit Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'wallet', label: 'Wallet' },
]

export const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'userId'>[] = [
  { name: 'Food', icon: 'Utensils', color: '#E07A5F', type: 'expense', isDefault: true },
  { name: 'Transport', icon: 'Car', color: '#3D5A80', type: 'expense', isDefault: true },
  { name: 'Rent', icon: 'Home', color: '#6B705C', type: 'expense', isDefault: true },
  { name: 'Shopping', icon: 'ShoppingBag', color: '#BC6C25', type: 'expense', isDefault: true },
  { name: 'Health', icon: 'HeartPulse', color: '#C1121F', type: 'expense', isDefault: true },
  { name: 'Education', icon: 'GraduationCap', color: '#2A9D8F', type: 'expense', isDefault: true },
  { name: 'Bills & Utilities', icon: 'Zap', color: '#E9C46A', type: 'expense', isDefault: true },
  { name: 'Entertainment', icon: 'Clapperboard', color: '#9B5DE5', type: 'expense', isDefault: true },
  { name: 'Travel', icon: 'Plane', color: '#00BBF9', type: 'expense', isDefault: true },
  { name: 'Others', icon: 'Package', color: '#6C757D', type: 'expense', isDefault: true },
  { name: 'Salary', icon: 'Wallet', color: '#2D6A4F', type: 'income', isDefault: true },
  { name: 'Freelance', icon: 'Briefcase', color: '#40916C', type: 'income', isDefault: true },
  { name: 'Investment', icon: 'TrendingUp', color: '#52B788', type: 'income', isDefault: true },
  { name: 'Other Income', icon: 'Coins', color: '#74C69D', type: 'income', isDefault: true },
]
