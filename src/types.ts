export type Currency = string

export interface CurrencyDef {
  /** Abbreviation, e.g. USD or USDT. */
  code: string
  /** Display name, e.g. "US dollar". */
  name: string
  /** Optional display symbol; the code is used when this is blank. */
  symbol?: string
}
export type TxType = 'expense' | 'income' | 'transfer'
export type CategoryType = 'expense' | 'income'
export type AccountKind = 'Cash' | 'Checking' | 'Savings' | 'Investment' | 'Crypto'
export type ThemeMode = 'light' | 'dark' | 'system'
export type DateFormat = 'd MMM yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd'
export type NumberLocale = 'en-US' | 'de-DE' | 'fr-FR'
export type WeekStart = 'monday' | 'sunday'

export interface Category {
  id: string
  name: string
  type: CategoryType
  icon: string
  color: string
}

export interface Account {
  id: string
  name: string
  kind: AccountKind
  balance: number
  last4?: string
  color: string
}

export interface ReceiptItem {
  name: string
  /** Optional price in major units. */
  amount?: number
}

/** Optional receipt for a transaction: a photo, a manual item list, or both. */
export interface Receipt {
  /** Uploaded image as a data URL. */
  image?: string
  items?: ReceiptItem[]
}

export interface Transaction {
  id: string
  type: TxType
  date: string
  description: string
  amount: number
  categoryId: string
  accountId: string
  toAccountId?: string
  note?: string
  receipt?: Receipt
}

export interface Budget {
  id: string
  categoryId: string
  month: string
  limit: number
}

export interface Goal {
  id: string
  name: string
  saved: number
  target: number
  targetDate: string
  icon: string
  color: string
}

export interface NotificationPrefs {
  budgetAlerts: boolean
  weeklySummary: boolean
  largeTransactions: boolean
}

export interface Settings {
  /** Display name used in the dashboard greeting. */
  displayName: string
  /** The one currency every amount is recorded and shown in. */
  currency: Currency
  theme: ThemeMode
  dateFormat: DateFormat
  numberLocale: NumberLocale
  defaultAccountId: string
  startPage: 'dashboard' | 'transactions'
  weekStartsOn: WeekStart
  notifications: NotificationPrefs
}

export interface AppState {
  currencies: CurrencyDef[]
  transactions: Transaction[]
  budgets: Budget[]
  goals: Goal[]
  accounts: Account[]
  categories: Category[]
  settings: Settings
}

export type TransactionDraft = Omit<Transaction, 'id'>
export type BudgetDraft = Omit<Budget, 'id'>
export type GoalDraft = Omit<Goal, 'id'>
export type AccountDraft = Omit<Account, 'id'>
export type CategoryDraft = Omit<Category, 'id'>
