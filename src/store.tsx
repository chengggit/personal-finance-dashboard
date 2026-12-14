import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  AccountDraft,
  AppState,
  BudgetDraft,
  CategoryDraft,
  CurrencyDef,
  GoalDraft,
  Settings,
  TransactionDraft,
} from './types'
import { seedState } from './data/seed'
import { api, fetchBootstrap, type SettingsPatch } from './lib/api'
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
  updateSettings: (patch: SettingsPatch) => void
  addCurrency: (currency: CurrencyDef) => void
  updateNotifications: (patch: Partial<Settings['notifications']>) => void
  importState: (next: AppState) => Promise<void>
  resetData: () => Promise<void>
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

  /** Writes go to the API; its bootstrap response replaces local state. */
  const runMutation = useCallback(
    (request: Promise<AppState>) => {
      request
        .then((next) => setState(normalizeState(next)))
        .catch((error) => {
          notify(error instanceof Error ? error.message : 'The change was not saved.', 'error')
        })
    },
    [notify],
  )

  const addTransaction = useCallback(
    (draft: TransactionDraft) => runMutation(api.addTransaction(draft)),
    [runMutation],
  )

  const updateTransaction = useCallback(
    (id: string, draft: TransactionDraft) => runMutation(api.updateTransaction(id, draft)),
    [runMutation],
  )

  const deleteTransaction = useCallback(
    (id: string) => runMutation(api.deleteTransaction(id)),
    [runMutation],
  )

  const addBudget = useCallback(
    (draft: BudgetDraft) => runMutation(api.addBudget(draft)),
    [runMutation],
  )

  const updateBudget = useCallback(
    (id: string, draft: BudgetDraft) => runMutation(api.updateBudget(id, draft)),
    [runMutation],
  )

  const deleteBudget = useCallback((id: string) => runMutation(api.deleteBudget(id)), [runMutation])

  const addGoal = useCallback((draft: GoalDraft) => runMutation(api.addGoal(draft)), [runMutation])

  const updateGoal = useCallback(
    (id: string, draft: GoalDraft) => runMutation(api.updateGoal(id, draft)),
    [runMutation],
  )

  const deleteGoal = useCallback((id: string) => runMutation(api.deleteGoal(id)), [runMutation])

  const addToGoal = useCallback(
    (id: string, amount: number) => runMutation(api.addToGoal(id, amount)),
    [runMutation],
  )

  const addAccount = useCallback(
    (draft: AccountDraft) => runMutation(api.addAccount(draft)),
    [runMutation],
  )

  const updateAccount = useCallback(
    (id: string, draft: AccountDraft) => runMutation(api.updateAccount(id, draft)),
    [runMutation],
  )

  const deleteAccount = useCallback(
    (id: string) => runMutation(api.deleteAccount(id)),
    [runMutation],
  )

  const addCategory = useCallback(
    (draft: CategoryDraft) => runMutation(api.addCategory(draft)),
    [runMutation],
  )

  const updateCategory = useCallback(
    (id: string, draft: CategoryDraft) => runMutation(api.updateCategory(id, draft)),
    [runMutation],
  )

  const deleteCategory = useCallback(
    (id: string) => runMutation(api.deleteCategory(id)),
    [runMutation],
  )

  const settingsTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingSettings = useRef<SettingsPatch>({})

  const flushSettings = useCallback(() => {
    const patch = pendingSettings.current
    pendingSettings.current = {}
    if (!Object.keys(patch).length) return
    api.updateSettings(patch).catch((error) => {
      notify(error instanceof Error ? error.message : 'Settings were not saved.', 'error')
    })
  }, [notify])

  const updateSettings = useCallback(
    (patch: SettingsPatch) => {
      setState((current) => ({
        ...current,
        settings: {
          ...current.settings,
          ...patch,
          notifications: patch.notifications
            ? { ...current.settings.notifications, ...patch.notifications }
            : current.settings.notifications,
        },
      }))

      const pending = pendingSettings.current
      pendingSettings.current = {
        ...pending,
        ...patch,
        notifications: patch.notifications
          ? { ...(pending.notifications ?? {}), ...patch.notifications }
          : pending.notifications,
      }
      if (settingsTimer.current) clearTimeout(settingsTimer.current)
      settingsTimer.current = setTimeout(flushSettings, 350)
    },
    [flushSettings],
  )

  const addCurrency = useCallback(
    (currency: CurrencyDef) => runMutation(api.addCurrency(currency)),
    [runMutation],
  )

  const updateNotifications = useCallback(
    (patch: Partial<Settings['notifications']>) => updateSettings({ notifications: patch }),
    [updateSettings],
  )

  const importState = useCallback(async (next: AppState) => {
    setState(normalizeState(await api.importState(next)))
  }, [])

  const resetData = useCallback(async () => {
    setState(normalizeState(await api.resetDemo()))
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
      importState,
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
      importState,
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
