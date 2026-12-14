import type { Db } from './db.ts'
import { DEFAULT_SETTINGS, seedReference } from './reference.ts'

/**
 * Demo workspace for dev:demo and db:seed. Dates are relative to today so the
 * dashboard always lands in the current month; amounts are fixed.
 */

const money = (value: number) => Math.round(value * 100)
const pad = (value: number) => String(value).padStart(2, '0')
const iso = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

interface TxTemplate {
  day: number
  type: 'expense' | 'income' | 'transfer'
  description: string
  amount: number
  categoryId: string
  accountId: string
  toAccountId?: string
  note?: string
}

const MONTHLY: TxTemplate[] = [
  {
    day: 1,
    type: 'income',
    description: 'Salary',
    amount: 6200,
    categoryId: 'cat-salary',
    accountId: 'acc-chase',
    note: 'Monthly payroll',
  },
  {
    day: 1,
    type: 'expense',
    description: 'Apartment rent',
    amount: 1450,
    categoryId: 'cat-housing',
    accountId: 'acc-chase',
    note: 'Downtown',
  },
  {
    day: 2,
    type: 'transfer',
    description: 'ATM withdrawal',
    amount: 400,
    categoryId: 'transfer',
    accountId: 'acc-chase',
    toAccountId: 'acc-cash',
  },
  {
    day: 2,
    type: 'expense',
    description: 'Whole Foods',
    amount: 86.4,
    categoryId: 'cat-groceries',
    accountId: 'acc-cash',
    note: 'Weekly shop',
  },
  {
    day: 3,
    type: 'expense',
    description: 'Home internet',
    amount: 42,
    categoryId: 'cat-utilities',
    accountId: 'acc-chase',
    note: 'Fiber plan',
  },
  {
    day: 4,
    type: 'expense',
    description: 'Coffee & breakfast',
    amount: 12.5,
    categoryId: 'cat-dining',
    accountId: 'acc-cash',
  },
  {
    day: 5,
    type: 'expense',
    description: 'Uber rides',
    amount: 18.2,
    categoryId: 'cat-transport',
    accountId: 'acc-chase',
  },
  {
    day: 6,
    type: 'expense',
    description: 'Spotify Premium',
    amount: 10.99,
    categoryId: 'cat-subscriptions',
    accountId: 'acc-chase',
    note: 'Monthly subscription',
  },
  {
    day: 7,
    type: 'expense',
    description: "Trader Joe's",
    amount: 112.75,
    categoryId: 'cat-groceries',
    accountId: 'acc-chase',
  },
  {
    day: 8,
    type: 'expense',
    description: 'Dinner at The Local Table',
    amount: 68,
    categoryId: 'cat-dining',
    accountId: 'acc-chase',
    note: 'With Sarah and Mike',
  },
  {
    day: 9,
    type: 'expense',
    description: 'Fuel',
    amount: 64,
    categoryId: 'cat-transport',
    accountId: 'acc-chase',
  },
  {
    day: 10,
    type: 'expense',
    description: 'Gym membership',
    amount: 65,
    categoryId: 'cat-health',
    accountId: 'acc-chase',
    note: 'Monthly',
  },
  {
    day: 11,
    type: 'transfer',
    description: 'Transfer to Binance',
    amount: 500,
    categoryId: 'transfer',
    accountId: 'acc-chase',
    toAccountId: 'acc-binance',
    note: 'Monthly allocation',
  },
  {
    day: 12,
    type: 'income',
    description: 'Freelance — brand identity',
    amount: 1100,
    categoryId: 'cat-freelance',
    accountId: 'acc-chase',
    note: 'Harbor Studio',
  },
  {
    day: 13,
    type: 'expense',
    description: 'Nike shoes',
    amount: 168,
    categoryId: 'cat-shopping',
    accountId: 'acc-chase',
  },
  {
    day: 14,
    type: 'expense',
    description: 'Pharmacy',
    amount: 32.5,
    categoryId: 'cat-health',
    accountId: 'acc-cash',
  },
  {
    day: 15,
    type: 'expense',
    description: 'Netflix',
    amount: 15.49,
    categoryId: 'cat-subscriptions',
    accountId: 'acc-chase',
  },
  {
    day: 16,
    type: 'expense',
    description: 'Electricity bill',
    amount: 98,
    categoryId: 'cat-utilities',
    accountId: 'acc-chase',
  },
  {
    day: 17,
    type: 'expense',
    description: 'Grocery run',
    amount: 64.5,
    categoryId: 'cat-groceries',
    accountId: 'acc-chase',
  },
  {
    day: 18,
    type: 'expense',
    description: 'Lunch with team',
    amount: 24.75,
    categoryId: 'cat-dining',
    accountId: 'acc-cash',
  },
  {
    day: 19,
    type: 'expense',
    description: 'Adobe Creative Cloud',
    amount: 52.99,
    categoryId: 'cat-subscriptions',
    accountId: 'acc-chase',
  },
  {
    day: 20,
    type: 'expense',
    description: 'Dinner & drinks',
    amount: 96.4,
    categoryId: 'cat-dining',
    accountId: 'acc-chase',
    note: 'Downtown',
  },
  {
    day: 21,
    type: 'expense',
    description: 'Cinema tickets',
    amount: 24,
    categoryId: 'cat-entertainment',
    accountId: 'acc-chase',
  },
  {
    day: 22,
    type: 'expense',
    description: 'Household supplies',
    amount: 78.9,
    categoryId: 'cat-shopping',
    accountId: 'acc-chase',
  },
  {
    day: 23,
    type: 'expense',
    description: 'Coffee',
    amount: 4.75,
    categoryId: 'cat-dining',
    accountId: 'acc-cash',
    note: 'Starbucks',
  },
  {
    day: 24,
    type: 'expense',
    description: 'Bookshop',
    amount: 36.5,
    categoryId: 'cat-shopping',
    accountId: 'acc-cash',
    note: 'Barnes & Noble',
  },
  {
    day: 25,
    type: 'income',
    description: 'Interest earned',
    amount: 140,
    categoryId: 'cat-interest',
    accountId: 'acc-bofa',
    note: 'Savings account',
  },
  {
    day: 26,
    type: 'expense',
    description: 'Car insurance',
    amount: 750,
    categoryId: 'cat-transport',
    accountId: 'acc-chase',
    note: 'Annual renewal',
  },
]

const ACCOUNTS = [
  {
    id: 'acc-cash',
    name: 'Cash',
    kind: 'Cash',
    opening: 300,
    last4: null,
    color: '#8F97A3',
  },
  {
    id: 'acc-chase',
    name: 'Chase',
    kind: 'Checking',
    opening: 5000,
    last4: '4821',
    color: '#3A404A',
  },
  {
    id: 'acc-bofa',
    name: 'Bank of America',
    kind: 'Savings',
    opening: 6000,
    last4: '7104',
    color: '#5F6772',
  },
  {
    id: 'acc-binance',
    name: 'Binance',
    kind: 'Crypto',
    opening: 3000,
    last4: 'Spot',
    color: '#B6BDC6',
  },
]

const BUDGETS: Array<{ categoryId: string; limit: number }> = [
  { categoryId: 'cat-housing', limit: 1700 },
  { categoryId: 'cat-groceries', limit: 600 },
  { categoryId: 'cat-dining', limit: 400 },
  { categoryId: 'cat-transport', limit: 900 },
  { categoryId: 'cat-shopping', limit: 500 },
  { categoryId: 'cat-entertainment', limit: 250 },
  { categoryId: 'cat-utilities', limit: 260 },
  { categoryId: 'cat-health', limit: 350 },
  { categoryId: 'cat-subscriptions', limit: 260 },
  { categoryId: 'cat-education', limit: 200 },
  { categoryId: 'cat-other-expense', limit: 200 },
]

export function seedDemo(db: Db, options: { today?: Date } = {}) {
  const today = options.today ?? new Date()
  const now = new Date().toISOString()
  const monthAnchor = new Date(today.getFullYear(), today.getMonth(), 1)

  db.exec('BEGIN')
  try {
    db.exec('DELETE FROM transactions')
    db.exec('DELETE FROM budgets')
    db.exec('DELETE FROM goals')
    db.exec('DELETE FROM accounts')

    const account = db.prepare(
      `INSERT INTO accounts (id, name, kind, opening_balance_minor, last4, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const item of ACCOUNTS) {
      account.run(
        item.id,
        item.name,
        item.kind,
        money(item.opening),
        item.last4,
        item.color,
        now,
        now,
      )
    }

    const transaction = db.prepare(
      `INSERT INTO transactions (id, type, date, description, amount_minor, category_id,
         account_id, to_account_id, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (let offset = -2; offset <= 0; offset += 1) {
      const month = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + offset, 1)
      const monthKey = `${month.getFullYear()}-${pad(month.getMonth() + 1)}`
      MONTHLY.forEach((template, index) => {
        const date = new Date(month.getFullYear(), month.getMonth(), template.day)
        // The current month stops at today so the dashboard has no future rows.
        if (date > today) return
        transaction.run(
          `tx-${monthKey}-${pad(index + 1)}`,
          template.type,
          iso(date),
          template.description,
          money(template.amount),
          template.categoryId,
          template.accountId,
          template.toAccountId ?? null,
          template.note ?? null,
          now,
          now,
        )
      })
    }

    const budget = db.prepare(
      `INSERT INTO budgets (id, category_id, month, limit_minor) VALUES (?, ?, ?, ?)`,
    )
    for (let offset = -2; offset <= 0; offset += 1) {
      const month = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + offset, 1)
      const monthKey = `${month.getFullYear()}-${pad(month.getMonth() + 1)}`
      BUDGETS.forEach((item, index) => {
        budget.run(`b-${monthKey}-${pad(index + 1)}`, item.categoryId, monthKey, money(item.limit))
      })
    }

    const goal = db.prepare(
      `INSERT INTO goals (id, name, saved_minor, target_minor, target_date, icon, color)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    const goalDate = (months: number) => {
      const date = new Date(today.getFullYear(), today.getMonth() + months, 1)
      return iso(date)
    }
    goal.run(
      'goal-laptop',
      'New laptop',
      money(1150),
      money(2400),
      goalDate(3),
      'Laptop',
      '#8F97A3',
    )
    goal.run(
      'goal-emergency',
      'Emergency fund',
      money(7800),
      money(12000),
      goalDate(9),
      'ShieldCheck',
      '#3A404A',
    )
    goal.run('goal-japan', 'Japan trip', money(4250), money(6000), goalDate(18), 'Plane', '#5F6772')

    db.prepare(
      "UPDATE settings SET default_account_id = 'acc-chase', display_name = 'Alex' WHERE id = 1",
    ).run()

    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

/** Wipes the workspace and rebuilds the demo one, for Settings → Reset demo data. */
export function resetToDemo(db: Db) {
  db.exec('BEGIN')
  try {
    db.exec('DELETE FROM transactions')
    db.exec('DELETE FROM budgets')
    db.exec('DELETE FROM goals')
    db.exec('DELETE FROM accounts')
    db.exec('DELETE FROM categories')
    // Settings references a currency, so point it at USD before pruning the
    // registry.
    db.prepare(
      `UPDATE settings SET display_name = ?, currency = ?, theme = ?, date_format = ?,
         number_locale = ?, default_account_id = NULL, start_page = ?, week_starts_on = ?,
         notifications_json = ?
       WHERE id = 1`,
    ).run(
      DEFAULT_SETTINGS.displayName,
      DEFAULT_SETTINGS.currency,
      DEFAULT_SETTINGS.theme,
      DEFAULT_SETTINGS.dateFormat,
      DEFAULT_SETTINGS.numberLocale,
      DEFAULT_SETTINGS.startPage,
      DEFAULT_SETTINGS.weekStartsOn,
      JSON.stringify(DEFAULT_SETTINGS.notifications),
    )
    db.exec("DELETE FROM currencies WHERE code NOT IN ('USD', 'EUR')")
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  seedReference(db)
  seedDemo(db)
}
