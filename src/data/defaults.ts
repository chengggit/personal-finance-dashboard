import type { AppState, CurrencyDef, Settings } from '../types'

export const DEFAULT_CURRENCIES: CurrencyDef[] = [
  { code: 'USD', name: 'US dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
]

export const DEFAULT_SETTINGS: Settings = {
  displayName: 'Alex',
  currency: 'USD',
  theme: 'system',
  dateFormat: 'd MMM yyyy',
  numberLocale: 'en-US',
  defaultAccountId: '',
  startPage: 'dashboard',
  weekStartsOn: 'monday',
  notifications: { budgetAlerts: true, weeklySummary: true, largeTransactions: false },
}

/** Placeholder before bootstrap arrives; the server owns the real data. */
export const emptyWorkspace = (): AppState => ({
  currencies: DEFAULT_CURRENCIES.map((item) => ({ ...item })),
  transactions: [],
  budgets: [],
  goals: [],
  accounts: [],
  categories: [],
  settings: { ...DEFAULT_SETTINGS, notifications: { ...DEFAULT_SETTINGS.notifications } },
})
