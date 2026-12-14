import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  Account,
  AccountDraft,
  AppState,
  Budget,
  BudgetDraft,
  Category,
  CategoryDraft,
  CurrencyDef,
  Goal,
  GoalDraft,
  Settings,
  Transaction,
  TransactionDraft,
} from './types'
import { seedState } from './data/seed'
import { fetchBootstrap } from './lib/api'
import { BootScreen } from './components/BootScreen'

type ToastTone = 'success' | 'error'
interface Toast {
  id: number
  message: string
  tone: ToastTone
}

interface AppContextValue {
  state: AppState
  toast: Toast | null
  notify: (message: string, tone?: ToastTone) => void
  dismissToast: () => void
  addTransaction: (draft: TransactionDraft) => void
  updateTransaction: (id: string, draft: TransactionDraft) => void
  deleteTransaction: (id: string) => void
  addBudget: (draft: BudgetDraft) => void
  updateBudget: (id: string, draft: BudgetDraft) => void
  deleteBudget: (id: string) => void
  addGoal: (draft: GoalDraft) => void
  updateGoal: (id: string, draft: GoalDraft) => void
  deleteGoal: (id: string) => void
  addToGoal: (id: string, amountUSD: number) => void
  addAccount: (draft: AccountDraft) => void
  updateAccount: (id: string, draft: AccountDraft) => void
  deleteAccount: (id: string) => void
  addCategory: (draft: CategoryDraft) => void
  updateCategory: (id: string, draft: CategoryDraft) => void
  deleteCategory: (id: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  addCurrency: (currency: CurrencyDef) => void
  updateNotifications: (patch: Partial<Settings['notifications']>) => void
  replaceState: (next: AppState) => void
  resetData: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

const cloneSeed = (): AppState => JSON.parse(JSON.stringify(seedState))

type StoredSettings = Partial<Settings> & {
  primaryCurrency?: string
  secondaryCurrency?: string | null
  fxRates?: Record<string, number>
  fxRate?: number
}

/** Older saves and imports predate newer settings fields, so fill the gaps. */
function withDefaultSettings(settings: StoredSettings): Settings {
  const rest = { ...settings }
  delete rest.primaryCurrency
  delete rest.secondaryCurrency
  delete rest.fxRates
  delete rest.fxRate
  const merged = { ...seedState.settings, ...rest }
  // Before the single-currency pass the workspace had a primary currency.
  if (settings.primaryCurrency && !settings.currency) {
    merged.currency = settings.primaryCurrency
  }
  return merged
}

/** Keeps the currency registry in step with the saved workspace. */
function normalizeState(parsed: AppState): AppState {
  const seed = cloneSeed()
  const currencies = [...seed.currencies]
  for (const def of parsed.currencies ?? []) {
    const index = currencies.findIndex((item) => item.code === def.code)
    if (index >= 0) currencies[index] = { ...currencies[index], ...def }
    else currencies.push({ ...def })
  }

  const settings = withDefaultSettings(parsed.settings ?? {})
  if (!currencies.some((item) => item.code === settings.currency)) {
    currencies.push({ code: settings.currency, name: settings.currency })
  }

  return { ...seed, ...parsed, currencies, settings }
}

function applyTransactionEffect(accounts: Account[], transaction: Transaction, direction: 1 | -1) {
  if (transaction.type === 'transfer') {
    return accounts.map((account) => {
      if (account.id === transaction.accountId) {
        return { ...account, balance: account.balance - transaction.amount * direction }
      }
      if (account.id === transaction.toAccountId) {
        return { ...account, balance: account.balance + transaction.amount * direction }
      }
      return account
    })
  }
  return accounts.map((account) => {
    if (account.id !== transaction.accountId) return account
    const delta = transaction.amount
    return {
      ...account,
      balance: account.balance + (transaction.type === 'income' ? delta : -delta) * direction,
    }
  })
}

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => cloneSeed())
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)

  const load = useCallback(async () => {
    setStatus('loading')
    setLoadError(null)
    try {
      setState(normalizeState(await fetchBootstrap()))
      setStatus('ready')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'The workspace API is not responding.')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const useDark =
        state.settings.theme === 'dark' || (state.settings.theme === 'system' && media.matches)
      document.documentElement.dataset.theme = useDark ? 'dark' : 'light'
      document.documentElement.style.colorScheme = useDark ? 'dark' : 'light'
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', useDark ? '#0a0b0d' : '#f6f7f9')
      try {
        // Cosmetic hint for the pre-paint script in index.html, not workspace data.
        localStorage.setItem('finance-theme', useDark ? 'dark' : 'light')
      } catch {
        // Storage may be unavailable; the theme still applies for this session.
      }
    }
    applyTheme()
    if (state.settings.theme === 'system') {
      media.addEventListener('change', applyTheme)
      return () => media.removeEventListener('change', applyTheme)
    }
    return undefined
  }, [state.settings.theme])

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    setToast({ id: Date.now(), message, tone })
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])

  const addTransaction = useCallback((draft: TransactionDraft) => {
    const transaction: Transaction = { ...draft, id: makeId('tx') }
    setState((current) => ({
      ...current,
      transactions: [transaction, ...current.transactions],
      accounts: applyTransactionEffect(current.accounts, transaction, 1),
    }))
  }, [])

  const updateTransaction = useCallback((id: string, draft: TransactionDraft) => {
    setState((current) => {
      const previous = current.transactions.find((item) => item.id === id)
      let accounts = current.accounts
      if (previous) {
        accounts = applyTransactionEffect(accounts, previous, -1)
      }
      const next: Transaction = { ...draft, id }
      accounts = applyTransactionEffect(accounts, next, 1)
      return {
        ...current,
        accounts,
        transactions: current.transactions.map((item) => (item.id === id ? next : item)),
      }
    })
  }, [])

  const deleteTransaction = useCallback((id: string) => {
    setState((current) => {
      const previous = current.transactions.find((item) => item.id === id)
      return {
        ...current,
        accounts: previous
          ? applyTransactionEffect(current.accounts, previous, -1)
          : current.accounts,
        transactions: current.transactions.filter((item) => item.id !== id),
      }
    })
  }, [])

  const addBudget = useCallback((draft: BudgetDraft) => {
    const budget: Budget = { ...draft, id: makeId('budget') }
    setState((current) => ({
      ...current,
      budgets: [...current.budgets, budget],
    }))
  }, [])

  const updateBudget = useCallback((id: string, draft: BudgetDraft) => {
    setState((current) => ({
      ...current,
      budgets: current.budgets.map((budget) => (budget.id === id ? { ...draft, id } : budget)),
    }))
  }, [])

  const deleteBudget = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      budgets: current.budgets.filter((budget) => budget.id !== id),
    }))
  }, [])

  const addGoal = useCallback((draft: GoalDraft) => {
    const goal: Goal = { ...draft, id: makeId('goal') }
    setState((current) => ({ ...current, goals: [...current.goals, goal] }))
  }, [])

  const updateGoal = useCallback((id: string, draft: GoalDraft) => {
    setState((current) => ({
      ...current,
      goals: current.goals.map((goal) => (goal.id === id ? { ...draft, id } : goal)),
    }))
  }, [])

  const deleteGoal = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      goals: current.goals.filter((goal) => goal.id !== id),
    }))
  }, [])

  const addToGoal = useCallback((id: string, amountUSD: number) => {
    setState((current) => ({
      ...current,
      goals: current.goals.map((goal) =>
        goal.id === id
          ? { ...goal, saved: Math.max(0, Math.min(goal.target, goal.saved + amountUSD)) }
          : goal,
      ),
    }))
  }, [])

  const addAccount = useCallback((draft: AccountDraft) => {
    const account: Account = { ...draft, id: makeId('acc') }
    setState((current) => ({
      ...current,
      accounts: [...current.accounts, account],
    }))
  }, [])

  const updateAccount = useCallback((id: string, draft: AccountDraft) => {
    setState((current) => ({
      ...current,
      accounts: current.accounts.map((account) => (account.id === id ? { ...draft, id } : account)),
    }))
  }, [])

  const deleteAccount = useCallback((id: string) => {
    setState((current) => {
      const fallback = current.accounts.find((account) => account.id !== id)
      if (!fallback) return current
      return {
        ...current,
        accounts: current.accounts.filter((account) => account.id !== id),
        transactions: current.transactions.map((transaction) => ({
          ...transaction,
          accountId: transaction.accountId === id ? fallback.id : transaction.accountId,
          toAccountId: transaction.toAccountId === id ? fallback.id : transaction.toAccountId,
        })),
      }
    })
  }, [])

  const addCategory = useCallback((draft: CategoryDraft) => {
    const category: Category = { ...draft, id: makeId('cat') }
    setState((current) => ({
      ...current,
      categories: [...current.categories, category],
    }))
  }, [])

  const updateCategory = useCallback((id: string, draft: CategoryDraft) => {
    setState((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === id ? { ...draft, id } : category,
      ),
    }))
  }, [])

  const deleteCategory = useCallback((id: string) => {
    setState((current) => {
      const category = current.categories.find((item) => item.id === id)
      if (!category) return current
      const fallbackId = category.type === 'expense' ? 'cat-other-expense' : 'cat-other-income'
      return {
        ...current,
        categories: current.categories.filter((item) => item.id !== id),
        budgets: current.budgets.filter((budget) => budget.categoryId !== id),
        transactions: current.transactions.map((transaction) =>
          transaction.categoryId === id ? { ...transaction, categoryId: fallbackId } : transaction,
        ),
      }
    })
  }, [])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((current) => ({
      ...current,
      settings: { ...current.settings, ...patch },
    }))
  }, [])

  const addCurrency = useCallback((currency: CurrencyDef) => {
    setState((current) => {
      const exists = current.currencies.some((item) => item.code === currency.code)
      const currencies = exists
        ? current.currencies.map((item) =>
            item.code === currency.code ? { ...item, ...currency } : item,
          )
        : [...current.currencies, currency]
      return { ...current, currencies }
    })
  }, [])

  const updateNotifications = useCallback((patch: Partial<Settings['notifications']>) => {
    setState((current) => ({
      ...current,
      settings: {
        ...current.settings,
        notifications: { ...current.settings.notifications, ...patch },
      },
    }))
  }, [])

  const replaceState = useCallback((next: AppState) => {
    setState(normalizeState(next))
  }, [])

  const resetData = useCallback(() => {
    setState(cloneSeed())
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      toast,
      notify,
      dismissToast,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addBudget,
      updateBudget,
      deleteBudget,
      addGoal,
      updateGoal,
      deleteGoal,
      addToGoal,
      addAccount,
      updateAccount,
      deleteAccount,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      addCurrency,
      updateNotifications,
      replaceState,
      resetData,
    }),
    [
      state,
      toast,
      notify,
      dismissToast,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addBudget,
      updateBudget,
      deleteBudget,
      addGoal,
      updateGoal,
      deleteGoal,
      addToGoal,
      addAccount,
      updateAccount,
      deleteAccount,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      addCurrency,
      updateNotifications,
      replaceState,
      resetData,
    ],
  )

  if (status !== 'ready') {
    return <BootScreen error={status === 'error' ? loadError : null} onRetry={() => void load()} />
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
