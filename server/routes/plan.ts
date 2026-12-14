import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'

import { buildBootstrap } from '../bootstrap.ts'
import type { Db } from '../db.ts'
import { HttpError, finiteNumber, minor, requiredString } from '../http.ts'

const MONTH = /^\d{4}-\d{2}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

function budgetPayload(db: Db, body: unknown) {
  const input = (body ?? {}) as Record<string, unknown>
  const categoryId = requiredString(input.categoryId, 'Category')
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(categoryId)) {
    throw new HttpError(400, 'That category does not exist.')
  }
  const month = typeof input.month === 'string' && MONTH.test(input.month) ? input.month : null
  if (!month) throw new HttpError(400, 'Pick a valid month.')
  const limit = finiteNumber(input.limit, 'Limit')
  if (limit <= 0) throw new HttpError(400, 'Limit must be greater than zero.')
  return { categoryId, month, limitMinor: minor(limit) }
}

function goalPayload(body: unknown) {
  const input = (body ?? {}) as Record<string, unknown>
  const target = finiteNumber(input.target, 'Target')
  const saved = finiteNumber(input.saved, 'Saved')
  if (target <= 0) throw new HttpError(400, 'Target must be greater than zero.')
  if (saved < 0) throw new HttpError(400, 'Saved cannot be negative.')
  const targetDate =
    typeof input.targetDate === 'string' && DATE.test(input.targetDate) ? input.targetDate : null
  if (!targetDate) throw new HttpError(400, 'Pick a target date.')
  return {
    name: requiredString(input.name, 'Goal name', 80),
    targetMinor: minor(target),
    savedMinor: minor(saved),
    targetDate,
    icon: typeof input.icon === 'string' ? input.icon : 'Plane',
    color: typeof input.color === 'string' ? input.color : '#8F97A3',
  }
}

export function registerPlanRoutes(app: FastifyInstance, db: Db) {
  app.post('/api/budgets', (request) => {
    const item = budgetPayload(db, request.body)
    const duplicate = db
      .prepare('SELECT 1 FROM budgets WHERE category_id = ? AND month = ?')
      .get(item.categoryId, item.month)
    if (duplicate) throw new HttpError(409, 'That category already has a budget this month.')
    db.prepare('INSERT INTO budgets (id, category_id, month, limit_minor) VALUES (?, ?, ?, ?)').run(
      randomUUID(),
      item.categoryId,
      item.month,
      item.limitMinor,
    )
    return buildBootstrap(db)
  })

  app.patch('/api/budgets/:id', (request) => {
    const { id } = request.params as { id: string }
    if (!db.prepare('SELECT 1 FROM budgets WHERE id = ?').get(id)) {
      throw new HttpError(404, 'Budget not found.')
    }
    const item = budgetPayload(db, request.body)
    const duplicate = db
      .prepare('SELECT 1 FROM budgets WHERE category_id = ? AND month = ? AND id != ?')
      .get(item.categoryId, item.month, id)
    if (duplicate) throw new HttpError(409, 'That category already has a budget this month.')
    db.prepare('UPDATE budgets SET category_id = ?, month = ?, limit_minor = ? WHERE id = ?').run(
      item.categoryId,
      item.month,
      item.limitMinor,
      id,
    )
    return buildBootstrap(db)
  })

  app.delete('/api/budgets/:id', (request) => {
    const { id } = request.params as { id: string }
    const result = db.prepare('DELETE FROM budgets WHERE id = ?').run(id)
    if (result.changes === 0) throw new HttpError(404, 'Budget not found.')
    return buildBootstrap(db)
  })

  app.post('/api/goals', (request) => {
    const item = goalPayload(request.body)
    db.prepare(
      `INSERT INTO goals (id, name, saved_minor, target_minor, target_date, icon, color)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      randomUUID(),
      item.name,
      item.savedMinor,
      item.targetMinor,
      item.targetDate,
      item.icon,
      item.color,
    )
    return buildBootstrap(db)
  })

  app.patch('/api/goals/:id', (request) => {
    const { id } = request.params as { id: string }
    if (!db.prepare('SELECT 1 FROM goals WHERE id = ?').get(id)) {
      throw new HttpError(404, 'Goal not found.')
    }
    const item = goalPayload(request.body)
    db.prepare(
      `UPDATE goals SET name = ?, saved_minor = ?, target_minor = ?, target_date = ?, icon = ?, color = ?
       WHERE id = ?`,
    ).run(item.name, item.savedMinor, item.targetMinor, item.targetDate, item.icon, item.color, id)
    return buildBootstrap(db)
  })

  app.delete('/api/goals/:id', (request) => {
    const { id } = request.params as { id: string }
    const result = db.prepare('DELETE FROM goals WHERE id = ?').run(id)
    if (result.changes === 0) throw new HttpError(404, 'Goal not found.')
    return buildBootstrap(db)
  })

  app.post('/api/goals/:id/entries', (request) => {
    const { id } = request.params as { id: string }
    const goal = db.prepare('SELECT saved_minor, target_minor FROM goals WHERE id = ?').get(id) as
      { saved_minor: number; target_minor: number } | undefined
    if (!goal) throw new HttpError(404, 'Goal not found.')
    const input = (request.body ?? {}) as Record<string, unknown>
    const amount = finiteNumber(input.amount, 'Amount')
    if (amount === 0) throw new HttpError(400, 'Enter an amount.')
    const next = Math.max(
      0,
      Math.min(goal.target_minor, goal.saved_minor + Math.round(amount * 100)),
    )
    db.prepare('UPDATE goals SET saved_minor = ? WHERE id = ?').run(next, id)
    return buildBootstrap(db)
  })
}
