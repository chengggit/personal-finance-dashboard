import type { Db } from './db.ts'

/**
 * Reference data every install needs: the currency registry and the category
 * catalogue. Kept in step with src/data/seed.ts until the frontend seed is
 * retired in the read-path phase.
 */

export const CURRENCIES = [
  { code: 'USD', name: 'US dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
] as const

export const CATEGORIES = [
  { id: 'cat-housing', name: 'Housing', type: 'expense', icon: 'Home', color: '#3A404A' },
  {
    id: 'cat-groceries',
    name: 'Groceries',
    type: 'expense',
    icon: 'ShoppingBasket',
    color: '#4E5560',
  },
  { id: 'cat-dining', name: 'Dining', type: 'expense', icon: 'UtensilsCrossed', color: '#626A76' },
  { id: 'cat-transport', name: 'Transport', type: 'expense', icon: 'Car', color: '#767F8B' },
  { id: 'cat-utilities', name: 'Utilities', type: 'expense', icon: 'Zap', color: '#8A93A0' },
  { id: 'cat-shopping', name: 'Shopping', type: 'expense', icon: 'ShoppingBag', color: '#9EA6B1' },
  {
    id: 'cat-entertainment',
    name: 'Entertainment',
    type: 'expense',
    icon: 'Clapperboard',
    color: '#B2B9C3',
  },
  { id: 'cat-health', name: 'Health', type: 'expense', icon: 'HeartPulse', color: '#C6CCD4' },
  {
    id: 'cat-subscriptions',
    name: 'Subscriptions',
    type: 'expense',
    icon: 'Repeat',
    color: '#565E69',
  },
  {
    id: 'cat-education',
    name: 'Education',
    type: 'expense',
    icon: 'GraduationCap',
    color: '#727B87',
  },
  { id: 'cat-travel', name: 'Travel', type: 'expense', icon: 'Plane', color: '#8F97A3' },
  { id: 'cat-personal', name: 'Personal', type: 'expense', icon: 'User', color: '#ABB2BC' },
  { id: 'cat-other-expense', name: 'Other', type: 'expense', icon: 'Shapes', color: '#C0C6CE' },
  { id: 'cat-salary', name: 'Salary', type: 'income', icon: 'Briefcase', color: '#3A404A' },
  { id: 'cat-freelance', name: 'Freelance', type: 'income', icon: 'Laptop', color: '#5F6772' },
  { id: 'cat-interest', name: 'Interest', type: 'income', icon: 'Percent', color: '#8F97A3' },
  { id: 'cat-refund', name: 'Refund', type: 'income', icon: 'RotateCcw', color: '#A5ADB8' },
  { id: 'cat-gift', name: 'Gift', type: 'income', icon: 'Gift', color: '#B9C0C9' },
  {
    id: 'cat-other-income',
    name: 'Other income',
    type: 'income',
    icon: 'CirclePlus',
    color: '#C0C6CE',
  },
] as const

export const DEFAULT_SETTINGS = {
  displayName: 'Alex',
  currency: 'USD',
  theme: 'system',
  dateFormat: 'd MMM yyyy',
  numberLocale: 'en-US',
  defaultAccountId: null,
  startPage: 'dashboard',
  weekStartsOn: 'monday',
  notifications: { budgetAlerts: true, weeklySummary: true, largeTransactions: false },
}

/** Idempotent: safe on every boot, and after a reset. */
export function seedReference(db: Db) {
  const currency = db.prepare(
    'INSERT INTO currencies (code, name, symbol) VALUES (?, ?, ?) ON CONFLICT (code) DO UPDATE SET name = excluded.name, symbol = excluded.symbol',
  )
  for (const item of CURRENCIES) currency.run(item.code, item.name, item.symbol)

  const category = db.prepare(
    'INSERT INTO categories (id, name, type, icon, color) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING',
  )
  for (const item of CATEGORIES) {
    category.run(item.id, item.name, item.type, item.icon, item.color)
  }

  db.prepare(
    `INSERT INTO settings (id, display_name, currency, theme, date_format, number_locale,
       default_account_id, start_page, week_starts_on, notifications_json)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO NOTHING`,
  ).run(
    DEFAULT_SETTINGS.displayName,
    DEFAULT_SETTINGS.currency,
    DEFAULT_SETTINGS.theme,
    DEFAULT_SETTINGS.dateFormat,
    DEFAULT_SETTINGS.numberLocale,
    DEFAULT_SETTINGS.defaultAccountId,
    DEFAULT_SETTINGS.startPage,
    DEFAULT_SETTINGS.weekStartsOn,
    JSON.stringify(DEFAULT_SETTINGS.notifications),
  )
}
