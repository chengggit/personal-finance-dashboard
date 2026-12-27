import type { Db } from './db.ts'
import { receiptFromColumns } from './receipt.ts'

/**
 * Turns the SQLite rows into the same shape the frontend's AppState uses, so
 * the read-path switch is a transport change rather than a data reshape.
 * Amounts are stored as minor units and leave the API as major units.
 */

const major = (minor: number) => minor / 100

interface SettingsRow {
  display_name: string
  currency: string
  theme: string
  date_format: string
  number_locale: string
  default_account_id: string | null
  start_page: string
  week_starts_on: string
  notifications_json: string
}

interface CurrencyRow {
  code: string
  name: string
  symbol: string | null
}

interface CategoryRow {
  id: string
  name: string
  type: string
  icon: string
  color: string
}

interface AccountRow {
  id: string
  name: string
  kind: string
  balance_minor: number
  last4: string | null
  color: string
}

interface TransactionRow {
  id: string
  type: string
  date: string
  description: string
  amount_minor: number
  category_id: string
  account_id: string
  to_account_id: string | null
  note: string | null
  receipt_image: string | null
  receipt_items_json: string | null
}

interface BudgetRow {
  id: string
  category_id: string
  month: string
  limit_minor: number
}

interface GoalRow {
  id: string
  name: string
  saved_minor: number
  target_minor: number
  target_date: string
  icon: string
  color: string
}

export function buildBootstrap(db: Db) {
  const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get() as
    SettingsRow | undefined
  if (!settings) throw new Error('settings row missing')

  const currencies = db
    .prepare('SELECT code, name, symbol FROM currencies ORDER BY rowid')
    .all() as unknown as CurrencyRow[]
  const categories = db
    .prepare('SELECT id, name, type, icon, color FROM categories ORDER BY rowid')
    .all() as unknown as CategoryRow[]

  // Balance = opening balance + income − expenses, with transfers moving money
  // between the two accounts they touch.
  const accounts = db
    .prepare(
      `SELECT a.id, a.name, a.kind, a.last4, a.color,
              a.opening_balance_minor + COALESCE(SUM(
                CASE t.type
                  WHEN 'income' THEN t.amount_minor
                  WHEN 'expense' THEN -t.amount_minor
                  WHEN 'transfer' THEN
                    CASE WHEN t.to_account_id = a.id THEN t.amount_minor ELSE -t.amount_minor END
                END
              ), 0) AS balance_minor
         FROM accounts a
         LEFT JOIN transactions t ON t.account_id = a.id OR t.to_account_id = a.id
         GROUP BY a.id
         ORDER BY a.rowid`,
    )
    .all() as unknown as AccountRow[]

  const transactions = db
    .prepare(
      `SELECT id, type, date, description, amount_minor, category_id, account_id,
              to_account_id, note, receipt_image, receipt_items_json
         FROM transactions
         ORDER BY date DESC, created_at DESC, id`,
    )
    .all() as unknown as TransactionRow[]

  const budgets = db
    .prepare('SELECT id, category_id, month, limit_minor FROM budgets ORDER BY month, rowid')
    .all() as unknown as BudgetRow[]

  const goals = db
    .prepare(
      `SELECT id, name, saved_minor, target_minor, target_date, icon, color
         FROM goals ORDER BY target_date, rowid`,
    )
    .all() as unknown as GoalRow[]

  return {
    settings: {
      displayName: settings.display_name,
      currency: settings.currency,
      theme: settings.theme,
      dateFormat: settings.date_format,
      numberLocale: settings.number_locale,
      defaultAccountId: settings.default_account_id ?? accounts[0]?.id ?? '',
      startPage: settings.start_page,
      weekStartsOn: settings.week_starts_on,
      notifications: JSON.parse(settings.notifications_json) as {
        budgetAlerts: boolean
        weeklySummary: boolean
        largeTransactions: boolean
      },
    },
    currencies: currencies.map((row) => ({
      code: row.code,
      name: row.name,
      symbol: row.symbol ?? undefined,
    })),
    categories,
    accounts: accounts.map((row) => ({
      id: row.id,
      name: row.name,
      kind: row.kind,
      balance: major(row.balance_minor),
      last4: row.last4 ?? undefined,
      color: row.color,
    })),
    transactions: transactions.map((row) => {
      const receipt = receiptFromColumns(row.receipt_image, row.receipt_items_json)
      return {
        id: row.id,
        type: row.type,
        date: row.date,
        description: row.description,
        amount: major(row.amount_minor),
        categoryId: row.category_id,
        accountId: row.account_id,
        toAccountId: row.to_account_id ?? undefined,
        note: row.note ?? undefined,
        ...(receipt ? { receipt } : {}),
      }
    }),
    budgets: budgets.map((row) => ({
      id: row.id,
      categoryId: row.category_id,
      month: row.month,
      limit: major(row.limit_minor),
    })),
    goals: goals.map((row) => ({
      id: row.id,
      name: row.name,
      saved: major(row.saved_minor),
      target: major(row.target_minor),
      targetDate: row.target_date,
      icon: row.icon,
      color: row.color,
    })),
  }
}
