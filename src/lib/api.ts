import type {
  AccountDraft,
  AppState,
  BudgetDraft,
  CategoryDraft,
  CurrencyDef,
  GoalDraft,
  Settings,
  TransactionDraft,
} from '../types'

export type SettingsPatch = Partial<Omit<Settings, 'notifications'>> & {
  notifications?: Partial<Settings['notifications']>
}

async function request(path: string, init?: RequestInit): Promise<AppState> {
  const response = await fetch(path, {
    ...init,
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
  })
  const body = (await response.json().catch(() => null)) as (AppState & { error?: string }) | null
  if (!response.ok) {
    throw new Error(body?.error ?? `The workspace API answered ${response.status}.`)
  }
  return body as AppState
}

const send = (path: string, method: string, body?: unknown) =>
  request(path, body === undefined ? { method } : { method, body: JSON.stringify(body) })

/** Loads the whole workspace from the local API. */
export async function fetchBootstrap(signal?: AbortSignal): Promise<AppState> {
  const response = await fetch('/api/bootstrap', { signal })
  if (!response.ok) {
    throw new Error(`The workspace API answered ${response.status}.`)
  }
  return (await response.json()) as AppState
}

export const api = {
  addTransaction: (draft: TransactionDraft) => send('/api/transactions', 'POST', draft),
  updateTransaction: (id: string, draft: TransactionDraft) =>
    send(`/api/transactions/${id}`, 'PATCH', draft),
  deleteTransaction: (id: string) => send(`/api/transactions/${id}`, 'DELETE'),

  addAccount: (draft: AccountDraft) => send('/api/accounts', 'POST', draft),
  updateAccount: (id: string, draft: AccountDraft) => send(`/api/accounts/${id}`, 'PATCH', draft),
  deleteAccount: (id: string) => send(`/api/accounts/${id}`, 'DELETE'),

  addBudget: (draft: BudgetDraft) => send('/api/budgets', 'POST', draft),
  updateBudget: (id: string, draft: BudgetDraft) => send(`/api/budgets/${id}`, 'PATCH', draft),
  deleteBudget: (id: string) => send(`/api/budgets/${id}`, 'DELETE'),

  addGoal: (draft: GoalDraft) => send('/api/goals', 'POST', draft),
  updateGoal: (id: string, draft: GoalDraft) => send(`/api/goals/${id}`, 'PATCH', draft),
  deleteGoal: (id: string) => send(`/api/goals/${id}`, 'DELETE'),
  addToGoal: (id: string, amount: number) => send(`/api/goals/${id}/entries`, 'POST', { amount }),

  addCategory: (draft: CategoryDraft) => send('/api/categories', 'POST', draft),
  updateCategory: (id: string, draft: CategoryDraft) =>
    send(`/api/categories/${id}`, 'PATCH', draft),
  deleteCategory: (id: string) => send(`/api/categories/${id}`, 'DELETE'),

  updateSettings: (patch: SettingsPatch) => send('/api/settings', 'PATCH', patch),
  addCurrency: (currency: CurrencyDef) => send('/api/currencies', 'POST', currency),

  importState: (state: AppState) => send('/api/import', 'POST', state),
  resetDemo: () => send('/api/reset-demo', 'POST'),
}
