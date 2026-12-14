import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'

import { buildBootstrap } from '../bootstrap.ts'
import type { Db } from '../db.ts'
import { HttpError, finiteNumber, minor, now, optionalString, requiredString } from '../http.ts'

const KINDS = new Set(['Cash', 'Checking', 'Savings', 'Investment', 'Crypto'])

function normalize(body: unknown) {
  const input = (body ?? {}) as Record<string, unknown>
  const kind = String(input.kind)
  if (!KINDS.has(kind)) throw new HttpError(400, 'Unknown account type.')
  return {
    name: requiredString(input.name, 'Account name', 80),
    kind,
    balance: finiteNumber(input.balance, 'Balance'),
    last4: optionalString(input.last4, 16),
    color: typeof input.color === 'string' && input.color.trim() ? input.color.trim() : '#8F97A3',
  }
}

/** Net of the transactions already booked against an account. */
function bookedBalance(db: Db, accountId: string) {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(
         CASE type
           WHEN 'income' THEN amount_minor
           WHEN 'expense' THEN -amount_minor
           WHEN 'transfer' THEN
             CASE WHEN to_account_id = ? THEN amount_minor ELSE -amount_minor END
         END
       ), 0) AS net
       FROM transactions
       WHERE account_id = ? OR to_account_id = ?`,
    )
    .get(accountId, accountId, accountId) as { net: number }
  return row.net
}

export function registerAccountRoutes(app: FastifyInstance, db: Db) {
  app.post('/api/accounts', (request) => {
    const item = normalize(request.body)
    const stamp = now()
    db.prepare(
      `INSERT INTO accounts (id, name, kind, opening_balance_minor, last4, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      randomUUID(),
      item.name,
      item.kind,
      minor(item.balance),
      item.last4,
      item.color,
      stamp,
      stamp,
    )
    return buildBootstrap(db)
  })

  app.patch('/api/accounts/:id', (request) => {
    const { id } = request.params as { id: string }
    if (!db.prepare('SELECT 1 FROM accounts WHERE id = ?').get(id)) {
      throw new HttpError(404, 'Account not found.')
    }
    const item = normalize(request.body)
    // The form edits the current balance, so back out the booked transactions to
    // store the opening balance that produces it.
    const opening = minor(item.balance) - bookedBalance(db, id)
    db.prepare(
      `UPDATE accounts SET name = ?, kind = ?, opening_balance_minor = ?, last4 = ?, color = ?, updated_at = ?
       WHERE id = ?`,
    ).run(item.name, item.kind, opening, item.last4, item.color, now(), id)
    return buildBootstrap(db)
  })

  app.delete('/api/accounts/:id', (request) => {
    const { id } = request.params as { id: string }
    if (!db.prepare('SELECT 1 FROM accounts WHERE id = ?').get(id)) {
      throw new HttpError(404, 'Account not found.')
    }
    const fallback = db
      .prepare('SELECT id FROM accounts WHERE id != ? ORDER BY rowid LIMIT 1')
      .get(id) as { id: string } | undefined
    if (!fallback) {
      throw new HttpError(409, 'Keep at least one account.')
    }
    db.exec('BEGIN')
    try {
      db.prepare('UPDATE transactions SET account_id = ? WHERE account_id = ?').run(fallback.id, id)
      db.prepare('UPDATE transactions SET to_account_id = ? WHERE to_account_id = ?').run(
        fallback.id,
        id,
      )
      db.prepare('DELETE FROM accounts WHERE id = ?').run(id)
      db.prepare('UPDATE settings SET default_account_id = ? WHERE default_account_id = ?').run(
        fallback.id,
        id,
      )
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return buildBootstrap(db)
  })
}
