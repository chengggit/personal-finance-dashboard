import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'

import { buildBootstrap } from '../bootstrap.ts'
import type { Db } from '../db.ts'
import { HttpError, finiteNumber, minor, now, optionalString, requiredString } from '../http.ts'
import { receiptColumns } from '../receipt.ts'

const TYPES = new Set(['expense', 'income', 'transfer'])
const DATE = /^\d{4}-\d{2}-\d{2}$/

function normalize(db: Db, body: unknown) {
  const input = (body ?? {}) as Record<string, unknown>
  const type = String(input.type)
  if (!TYPES.has(type)) {
    throw new HttpError(400, 'Unknown transaction type.')
  }

  const amount = finiteNumber(input.amount, 'Amount')
  if (amount <= 0) {
    throw new HttpError(400, 'Amount must be greater than zero.')
  }

  const date = typeof input.date === 'string' && DATE.test(input.date) ? input.date : null
  if (!date) {
    throw new HttpError(400, 'Pick a valid date.')
  }

  const description = requiredString(input.description, 'Description')
  const accountId = requiredString(input.accountId, 'Account')
  if (!db.prepare('SELECT 1 FROM accounts WHERE id = ?').get(accountId)) {
    throw new HttpError(400, 'That account does not exist.')
  }

  let toAccountId: string | null = null
  let categoryId: string
  if (type === 'transfer') {
    toAccountId = requiredString(input.toAccountId, 'Destination account')
    if (toAccountId === accountId) {
      throw new HttpError(400, 'Choose a different destination account.')
    }
    if (!db.prepare('SELECT 1 FROM accounts WHERE id = ?').get(toAccountId)) {
      throw new HttpError(400, 'That destination account does not exist.')
    }
    categoryId = 'transfer'
  } else {
    categoryId = requiredString(input.categoryId, 'Category')
    if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(categoryId)) {
      throw new HttpError(400, 'That category does not exist.')
    }
  }

  return {
    type,
    date,
    description,
    amountMinor: minor(amount),
    categoryId,
    accountId,
    toAccountId,
    note: optionalString(input.note),
    receipt: receiptColumns(input.receipt),
  }
}

export function registerTransactionRoutes(app: FastifyInstance, db: Db) {
  app.post('/api/transactions', (request) => {
    const item = normalize(db, request.body)
    const stamp = now()
    db.prepare(
      `INSERT INTO transactions (id, type, date, description, amount_minor, category_id,
         account_id, to_account_id, note, receipt_image, receipt_items_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      randomUUID(),
      item.type,
      item.date,
      item.description,
      item.amountMinor,
      item.categoryId,
      item.accountId,
      item.toAccountId,
      item.note,
      item.receipt.image,
      item.receipt.itemsJson,
      stamp,
      stamp,
    )
    return buildBootstrap(db)
  })

  app.patch('/api/transactions/:id', (request) => {
    const { id } = request.params as { id: string }
    if (!db.prepare('SELECT 1 FROM transactions WHERE id = ?').get(id)) {
      throw new HttpError(404, 'Transaction not found.')
    }
    const item = normalize(db, request.body)
    db.prepare(
      `UPDATE transactions SET type = ?, date = ?, description = ?, amount_minor = ?,
         category_id = ?, account_id = ?, to_account_id = ?, note = ?, receipt_image = ?,
         receipt_items_json = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      item.type,
      item.date,
      item.description,
      item.amountMinor,
      item.categoryId,
      item.accountId,
      item.toAccountId,
      item.note,
      item.receipt.image,
      item.receipt.itemsJson,
      now(),
      id,
    )
    return buildBootstrap(db)
  })

  app.delete('/api/transactions/:id', (request) => {
    const { id } = request.params as { id: string }
    const result = db.prepare('DELETE FROM transactions WHERE id = ?').run(id)
    if (result.changes === 0) throw new HttpError(404, 'Transaction not found.')
    return buildBootstrap(db)
  })
}
