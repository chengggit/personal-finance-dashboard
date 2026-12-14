import type { FastifyInstance } from 'fastify'

import { buildBootstrap } from '../bootstrap.ts'
import type { Db } from '../db.ts'
import { HttpError, optionalString, requiredString } from '../http.ts'

const THEMES = new Set(['light', 'dark', 'system'])
const DATE_FORMATS = new Set(['d MMM yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd'])
const LOCALES = new Set(['en-US', 'de-DE', 'fr-FR'])
const START_PAGES = new Set(['dashboard', 'transactions'])
const WEEK_STARTS = new Set(['monday', 'sunday'])
const CATEGORY_TYPES = new Set(['expense', 'income'])
const CODE = /^[A-Z0-9]{2,6}$/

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

function categoryPayload(body: unknown) {
  const input = (body ?? {}) as Record<string, unknown>
  const type = String(input.type)
  if (!CATEGORY_TYPES.has(type)) throw new HttpError(400, 'Unknown category type.')
  return {
    name: requiredString(input.name, 'Category name', 60),
    type,
    icon: typeof input.icon === 'string' && input.icon ? input.icon : 'Shapes',
    color: typeof input.color === 'string' && input.color ? input.color : '#8F97A3',
  }
}

function updateSettings(db: Db, body: unknown) {
  const current = db.prepare('SELECT * FROM settings WHERE id = 1').get() as unknown as SettingsRow
  const input = (body ?? {}) as Record<string, unknown>
  const notifications = {
    ...(JSON.parse(current.notifications_json) as Record<string, boolean>),
    ...((input.notifications as Record<string, boolean> | undefined) ?? {}),
  }

  const displayName =
    input.displayName === undefined
      ? current.display_name
      : requiredString(input.displayName, 'Name', 40)
  const currency = input.currency === undefined ? current.currency : String(input.currency)
  if (!db.prepare('SELECT 1 FROM currencies WHERE code = ?').get(currency)) {
    throw new HttpError(400, 'That currency is not in the registry.')
  }
  const theme = input.theme === undefined ? current.theme : String(input.theme)
  if (!THEMES.has(theme)) throw new HttpError(400, 'Unknown theme.')
  const dateFormat = input.dateFormat === undefined ? current.date_format : String(input.dateFormat)
  if (!DATE_FORMATS.has(dateFormat)) throw new HttpError(400, 'Unknown date format.')
  const numberLocale =
    input.numberLocale === undefined ? current.number_locale : String(input.numberLocale)
  if (!LOCALES.has(numberLocale)) throw new HttpError(400, 'Unknown number format.')
  const startPage = input.startPage === undefined ? current.start_page : String(input.startPage)
  if (!START_PAGES.has(startPage)) throw new HttpError(400, 'Unknown start page.')
  const weekStartsOn =
    input.weekStartsOn === undefined ? current.week_starts_on : String(input.weekStartsOn)
  if (!WEEK_STARTS.has(weekStartsOn)) throw new HttpError(400, 'Unknown week start.')

  let defaultAccountId = current.default_account_id
  if (input.defaultAccountId !== undefined) {
    defaultAccountId = input.defaultAccountId ? String(input.defaultAccountId) : null
    if (
      defaultAccountId &&
      !db.prepare('SELECT 1 FROM accounts WHERE id = ?').get(defaultAccountId)
    ) {
      throw new HttpError(400, 'That default account does not exist.')
    }
  }

  db.prepare(
    `UPDATE settings SET display_name = ?, currency = ?, theme = ?, date_format = ?,
       number_locale = ?, default_account_id = ?, start_page = ?, week_starts_on = ?,
       notifications_json = ?
     WHERE id = 1`,
  ).run(
    displayName,
    currency,
    theme,
    dateFormat,
    numberLocale,
    defaultAccountId,
    startPage,
    weekStartsOn,
    JSON.stringify(notifications),
  )
}

export function registerWorkspaceRoutes(app: FastifyInstance, db: Db) {
  app.patch('/api/settings', (request) => {
    updateSettings(db, request.body)
    return buildBootstrap(db)
  })

  app.post('/api/currencies', (request) => {
    const input = (request.body ?? {}) as Record<string, unknown>
    const code = requiredString(input.code, 'Abbreviation', 6).toUpperCase()
    if (!CODE.test(code)) throw new HttpError(400, 'Use a 2–6 character abbreviation.')
    const name = requiredString(input.name, 'Name', 32)
    const symbol = optionalString(input.symbol, 4)
    db.prepare(
      `INSERT INTO currencies (code, name, symbol) VALUES (?, ?, ?)
       ON CONFLICT (code) DO UPDATE SET name = excluded.name, symbol = excluded.symbol`,
    ).run(code, name, symbol)
    return buildBootstrap(db)
  })

  app.post('/api/categories', (request) => {
    const item = categoryPayload(request.body)
    db.prepare('INSERT INTO categories (id, name, type, icon, color) VALUES (?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      item.name,
      item.type,
      item.icon,
      item.color,
    )
    return buildBootstrap(db)
  })

  app.patch('/api/categories/:id', (request) => {
    const { id } = request.params as { id: string }
    if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(id)) {
      throw new HttpError(404, 'Category not found.')
    }
    const item = categoryPayload(request.body)
    db.prepare('UPDATE categories SET name = ?, type = ?, icon = ?, color = ? WHERE id = ?').run(
      item.name,
      item.type,
      item.icon,
      item.color,
      id,
    )
    return buildBootstrap(db)
  })

  app.delete('/api/categories/:id', (request) => {
    const { id } = request.params as { id: string }
    const category = db.prepare('SELECT type FROM categories WHERE id = ?').get(id) as
      { type: 'expense' | 'income' } | undefined
    if (!category) throw new HttpError(404, 'Category not found.')
    if (id === 'cat-other-expense' || id === 'cat-other-income') {
      throw new HttpError(409, 'The Other category cannot be deleted.')
    }
    const fallback = category.type === 'expense' ? 'cat-other-expense' : 'cat-other-income'
    db.exec('BEGIN')
    try {
      db.prepare('UPDATE transactions SET category_id = ? WHERE category_id = ?').run(fallback, id)
      db.prepare('DELETE FROM budgets WHERE category_id = ?').run(id)
      db.prepare('DELETE FROM categories WHERE id = ?').run(id)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return buildBootstrap(db)
  })
}
