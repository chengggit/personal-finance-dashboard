import type { Db } from './db.ts'
import { HttpError, minor, now } from './http.ts'
import { receiptColumns } from './receipt.ts'
import { CURRENCIES, DEFAULT_SETTINGS, seedReference } from './reference.ts'

/**
 * Replaces the whole workspace from an exported JSON payload. Accounts export
 * their derived balance, so the opening balance is backed out of the imported
 * transactions to keep the round-trip identical.
 */

interface ImportInput {
  settings?: Record<string, unknown>
  currencies?: Array<{ code?: string; name?: string; symbol?: string }>
  categories?: Array<{ id?: string; name?: string; type?: string; icon?: string; color?: string }>
  accounts?: Array<{
    id?: string
    name?: string
    kind?: string
    balance?: number
    last4?: string
    color?: string
  }>
  transactions?: Array<{
    id?: string
    type?: string
    date?: string
    description?: string
    amount?: number
    categoryId?: string
    accountId?: string
    toAccountId?: string
    note?: string
    receipt?: {
      image?: string
      items?: Array<{ name?: string; amount?: number }>
    }
  }>
  budgets?: Array<{ id?: string; categoryId?: string; month?: string; limit?: number }>
  goals?: Array<{
    id?: string
    name?: string
    saved?: number
    target?: number
    targetDate?: string
    icon?: string
    color?: string
  }>
}

const text = (value: unknown, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback

const count = (value: unknown) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const theEnum = (value: unknown, allowed: string[], fallback: string) =>
  typeof value === 'string' && allowed.includes(value) ? value : fallback

export function importWorkspace(db: Db, body: unknown) {
  const input = (body ?? {}) as ImportInput
  if (
    !input ||
    !Array.isArray(input.accounts) ||
    !Array.isArray(input.categories) ||
    !Array.isArray(input.transactions) ||
    !Array.isArray(input.budgets) ||
    !Array.isArray(input.goals)
  ) {
    throw new HttpError(400, 'Import needs accounts, categories, transactions, budgets and goals.')
  }

  const stamp = now()
  const accounts = input.accounts.map((item) => ({
    id: text(item.id) || crypto.randomUUID(),
    name: text(item.name, 'Account'),
    kind: text(item.kind, 'Checking'),
    balance: count(item.balance),
    last4: item.last4 ? text(item.last4) : null,
    color: text(item.color, '#8F97A3'),
  }))
  const accountIds = new Set(accounts.map((item) => item.id))

  const categories = input.categories.map((item) => ({
    id: text(item.id) || crypto.randomUUID(),
    name: text(item.name, 'Category'),
    type: item.type === 'income' ? 'income' : 'expense',
    icon: text(item.icon, 'Shapes'),
    color: text(item.color, '#8F97A3'),
  }))

  const transactions = input.transactions.map((item) => {
    if (!accountIds.has(text(item.accountId))) {
      throw new HttpError(400, 'Import references an unknown account.')
    }
    const type = item.type === 'income' || item.type === 'transfer' ? item.type : 'expense'
    return {
      id: text(item.id) || crypto.randomUUID(),
      type,
      date: text(item.date, stamp.slice(0, 10)),
      description: text(item.description, 'Imported transaction'),
      amount: minor(count(item.amount)),
      categoryId: type === 'transfer' ? 'transfer' : text(item.categoryId, 'cat-other-expense'),
      accountId: text(item.accountId),
      toAccountId: item.toAccountId ? text(item.toAccountId) : null,
      note: item.note ? text(item.note) : null,
      receipt: receiptColumns(item.receipt),
    }
  })

  // Opening balance = exported balance minus what the transactions account for.
  const booked = new Map<string, number>()
  for (const item of transactions) {
    const delta = item.type === 'income' ? item.amount : -item.amount
    if (item.type === 'transfer') {
      booked.set(item.accountId, (booked.get(item.accountId) ?? 0) - item.amount)
      if (item.toAccountId) {
        booked.set(item.toAccountId, (booked.get(item.toAccountId) ?? 0) + item.amount)
      }
    } else {
      booked.set(item.accountId, (booked.get(item.accountId) ?? 0) + delta)
    }
  }

  const settings = input.settings ?? {}
  const currencies =
    Array.isArray(input.currencies) && input.currencies.length ? input.currencies : CURRENCIES
  const currencyRows = currencies
    .map((item) => ({
      code: text(item.code).toUpperCase(),
      name: text(item.name, text(item.code).toUpperCase()),
      symbol: item.symbol ? text(item.symbol) : null,
    }))
    .filter((item) => /^[A-Z0-9]{2,6}$/.test(item.code))
  const currency = text(settings.currency, text(settings.primaryCurrency, 'USD')).toUpperCase()
  if (!currencyRows.some((item) => item.code === currency)) {
    currencyRows.push({ code: currency, name: currency, symbol: null })
  }

  const defaultAccountId =
    settings.defaultAccountId && accountIds.has(String(settings.defaultAccountId))
      ? String(settings.defaultAccountId)
      : (accounts[0]?.id ?? null)

  const notifications = {
    ...DEFAULT_SETTINGS.notifications,
    ...((settings.notifications as Record<string, boolean> | undefined) ?? {}),
  }

  db.exec('BEGIN')
  try {
    db.exec('DELETE FROM transactions')
    db.exec('DELETE FROM budgets')
    db.exec('DELETE FROM goals')
    // Settings references a currency, so it goes before the registry.
    db.exec('DELETE FROM settings')
    db.exec('DELETE FROM accounts')
    db.exec('DELETE FROM categories')
    db.exec('DELETE FROM currencies')

    const currencyInsert = db.prepare(
      'INSERT INTO currencies (code, name, symbol) VALUES (?, ?, ?)',
    )
    for (const item of currencyRows) currencyInsert.run(item.code, item.name, item.symbol)

    const categoryInsert = db.prepare(
      'INSERT INTO categories (id, name, type, icon, color) VALUES (?, ?, ?, ?, ?)',
    )
    for (const item of categories) {
      categoryInsert.run(item.id, item.name, item.type, item.icon, item.color)
    }

    const accountInsert = db.prepare(
      `INSERT INTO accounts (id, name, kind, opening_balance_minor, last4, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const item of accounts) {
      accountInsert.run(
        item.id,
        item.name,
        item.kind,
        minor(item.balance) - (booked.get(item.id) ?? 0),
        item.last4,
        item.color,
        stamp,
        stamp,
      )
    }

    const transactionInsert = db.prepare(
      `INSERT INTO transactions (id, type, date, description, amount_minor, category_id,
         account_id, to_account_id, note, receipt_image, receipt_items_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const item of transactions) {
      transactionInsert.run(
        item.id,
        item.type,
        item.date,
        item.description,
        item.amount,
        item.categoryId,
        item.accountId,
        item.toAccountId,
        item.note,
        item.receipt.image,
        item.receipt.itemsJson,
        stamp,
        stamp,
      )
    }

    const budgetInsert = db.prepare(
      'INSERT INTO budgets (id, category_id, month, limit_minor) VALUES (?, ?, ?, ?)',
    )
    for (const item of input.budgets) {
      budgetInsert.run(
        text(item.id) || crypto.randomUUID(),
        text(item.categoryId, 'cat-other-expense'),
        text(item.month, stamp.slice(0, 7)),
        minor(count(item.limit)),
      )
    }

    const goalInsert = db.prepare(
      `INSERT INTO goals (id, name, saved_minor, target_minor, target_date, icon, color)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const item of input.goals) {
      goalInsert.run(
        text(item.id) || crypto.randomUUID(),
        text(item.name, 'Goal'),
        minor(count(item.saved)),
        minor(count(item.target)),
        text(item.targetDate, stamp.slice(0, 10)),
        text(item.icon, 'Plane'),
        text(item.color, '#8F97A3'),
      )
    }

    db.prepare(
      `INSERT INTO settings (id, display_name, currency, theme, date_format, number_locale,
         default_account_id, start_page, week_starts_on, notifications_json)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      text(settings.displayName, DEFAULT_SETTINGS.displayName),
      currency,
      theEnum(settings.theme, ['light', 'dark', 'system'], DEFAULT_SETTINGS.theme),
      theEnum(
        settings.dateFormat,
        ['d MMM yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd'],
        DEFAULT_SETTINGS.dateFormat,
      ),
      theEnum(settings.numberLocale, ['en-US', 'de-DE', 'fr-FR'], DEFAULT_SETTINGS.numberLocale),
      defaultAccountId,
      theEnum(settings.startPage, ['dashboard', 'transactions'], DEFAULT_SETTINGS.startPage),
      theEnum(settings.weekStartsOn, ['monday', 'sunday'], DEFAULT_SETTINGS.weekStartsOn),
      JSON.stringify(notifications),
    )

    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  seedReference(db)
}
