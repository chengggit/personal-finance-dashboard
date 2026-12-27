import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { buildApp } from './app.ts'

const dbPath = join(mkdtempSync(join(tmpdir(), 'fdb-')), 'test.db')
const app = buildApp({ dbPath })

before(async () => {
  await app.ready()
})

after(async () => {
  await app.close()
})

const call = async (method: string, url: string, payload?: unknown) => {
  const response = await app.inject({
    method,
    url,
    ...(payload === undefined ? {} : { payload: payload as Record<string, unknown> }),
  })
  return { status: response.statusCode, body: response.json() }
}

test('bootstrap has reference data and no workspace rows', async () => {
  const { status, body } = await call('GET', '/api/bootstrap')
  assert.equal(status, 200)
  assert.equal(body.currencies.length, 2)
  assert.equal(body.categories.length, 19)
  assert.equal(body.accounts.length, 0)
  assert.equal(body.settings.currency, 'USD')
})

test('transactions persist and move the derived balance', async () => {
  const account = (
    await call('POST', '/api/accounts', {
      name: 'Test',
      kind: 'Checking',
      balance: 100,
      color: '#000000',
    })
  ).body
  const id = account.accounts[0].id

  const added = (
    await call('POST', '/api/transactions', {
      type: 'expense',
      date: '2026-12-01',
      description: 'Lunch',
      amount: 25.5,
      categoryId: 'cat-dining',
      accountId: id,
    })
  ).body
  assert.equal(added.accounts[0].balance, 74.5)

  const tx = added.transactions[0]
  const updated = (await call('PATCH', `/api/transactions/${tx.id}`, { ...tx, amount: 10 })).body
  assert.equal(updated.accounts[0].balance, 90)

  const deleted = (await call('DELETE', `/api/transactions/${tx.id}`)).body
  assert.equal(deleted.accounts[0].balance, 100)
  assert.equal(deleted.transactions.length, 0)

  await call('DELETE', `/api/accounts/${id}`)
})

test('transfers move both accounts', async () => {
  await call('POST', '/api/accounts', { name: 'One', kind: 'Checking', balance: 500 })
  const twoBody = (
    await call('POST', '/api/accounts', { name: 'Two', kind: 'Savings', balance: 200 })
  ).body
  const one = twoBody.accounts.find((item: { name: string }) => item.name === 'One').id
  const two = twoBody.accounts.find((item: { name: string }) => item.name === 'Two').id
  const body = (
    await call('POST', '/api/transactions', {
      type: 'transfer',
      date: '2026-12-02',
      description: 'Move',
      amount: 100,
      categoryId: 'transfer',
      accountId: one,
      toAccountId: two,
    })
  ).body
  const balances = Object.fromEntries(
    body.accounts.map((item: { id: string; balance: number }) => [item.id, item.balance]),
  )
  assert.equal(balances[one], 400)
  assert.equal(balances[two], 300)
})

test('invalid transactions are rejected', async () => {
  const response = await call('POST', '/api/transactions', {
    type: 'expense',
    date: '2026-12-01',
    description: '',
    amount: 5,
    categoryId: 'cat-dining',
    accountId: 'missing',
  })
  assert.equal(response.status, 400)
})

test('receipts store an image or a manual item list', async () => {
  const account = (
    await call('POST', '/api/accounts', {
      name: 'Receipt account',
      kind: 'Checking',
      balance: 50,
    })
  ).body.accounts.find((item: { name: string }) => item.name === 'Receipt account')
  const image =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII='

  const withImage = (
    await call('POST', '/api/transactions', {
      type: 'expense',
      date: '2026-12-04',
      description: 'Hardware store',
      amount: 24.5,
      categoryId: 'cat-shopping',
      accountId: account.id,
      receipt: { image },
    })
  ).body
  const tx = withImage.transactions.find(
    (item: { description: string }) => item.description === 'Hardware store',
  )
  assert.equal(tx.receipt.image, image)

  const withItems = (
    await call('PATCH', `/api/transactions/${tx.id}`, {
      ...tx,
      receipt: {
        items: [{ name: 'Wood screws', amount: 4.99 }, { name: 'Sanding block' }],
      },
    })
  ).body
  const updated = withItems.transactions.find((item: { id: string }) => item.id === tx.id)
  assert.deepEqual(updated.receipt, {
    items: [{ name: 'Wood screws', amount: 4.99 }, { name: 'Sanding block' }],
  })

  // Receipts survive an export/import round-trip.
  const exported = (await call('GET', '/api/export')).body
  const imported = (await call('POST', '/api/import', exported)).body
  assert.deepEqual(
    imported.transactions.find((item: { id: string }) => item.id === tx.id).receipt,
    updated.receipt,
  )

  const invalid = await call('POST', '/api/transactions', {
    type: 'expense',
    date: '2026-12-04',
    description: 'Bad receipt',
    amount: 1,
    categoryId: 'cat-shopping',
    accountId: account.id,
    receipt: { items: [{ amount: 3 }] },
  })
  assert.equal(invalid.status, 400)

  const cleared = (
    await call('PATCH', `/api/transactions/${tx.id}`, {
      ...tx,
      amount: 24.5,
      receipt: undefined,
    })
  ).body.transactions.find((item: { id: string }) => item.id === tx.id)
  assert.equal(cleared.receipt, undefined)

  await call('DELETE', `/api/transactions/${tx.id}`)
  await call('DELETE', `/api/accounts/${account.id}`)
})

test('goal entries clamp to the target', async () => {
  const goal = (
    await call('POST', '/api/goals', {
      name: 'Trip',
      saved: 0,
      target: 1000,
      targetDate: '2027-01-01',
    })
  ).body.goals[0]
  const filled = (await call('POST', `/api/goals/${goal.id}/entries`, { amount: 5000 })).body
    .goals[0]
  assert.equal(filled.saved, 1000)
  const emptied = (await call('POST', `/api/goals/${goal.id}/entries`, { amount: -5000 })).body
    .goals[0]
  assert.equal(emptied.saved, 0)
})

test('duplicate budgets are rejected', async () => {
  const first = await call('POST', '/api/budgets', {
    categoryId: 'cat-travel',
    month: '2027-01',
    limit: 100,
  })
  assert.equal(first.status, 200)
  const second = await call('POST', '/api/budgets', {
    categoryId: 'cat-travel',
    month: '2027-01',
    limit: 200,
  })
  assert.equal(second.status, 409)
})

test('deleting a category moves transactions to Other', async () => {
  const category = (
    await call('POST', '/api/categories', {
      name: 'Temp',
      type: 'expense',
      icon: 'Shapes',
      color: '#000000',
    })
  ).body.categories.find((item: { name: string }) => item.name === 'Temp')
  const account = (
    await call('POST', '/api/accounts', { name: 'Temp account', kind: 'Cash', balance: 10 })
  ).body.accounts[0]
  const tx = (
    await call('POST', '/api/transactions', {
      type: 'expense',
      date: '2026-12-03',
      description: 'Temp tx',
      amount: 1,
      categoryId: category.id,
      accountId: account.id,
    })
  ).body.transactions[0]
  const body = (await call('DELETE', `/api/categories/${category.id}`)).body
  assert.equal(
    body.categories.some((item: { id: string }) => item.id === category.id),
    false,
  )
  assert.equal(
    body.transactions.find((item: { id: string }) => item.id === tx.id).categoryId,
    'cat-other-expense',
  )
})

test('export/import round-trips balances', async () => {
  const before = (await call('GET', '/api/export')).body
  const imported = (await call('POST', '/api/import', before)).body
  assert.equal(imported.accounts.length, before.accounts.length)
  assert.deepEqual(
    imported.accounts.map((item: { balance: number }) => item.balance),
    before.accounts.map((item: { balance: number }) => item.balance),
  )
})
