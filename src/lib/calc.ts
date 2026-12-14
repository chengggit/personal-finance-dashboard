import type { Transaction } from '../types'
import { daysInMonth, monthOf, toUSD } from './format'

export const transactionUSD = (tx: Transaction) => toUSD(tx.amount, tx.currency)

export function totalsFor(transactions: Transaction[]) {
  let income = 0
  let expenses = 0
  for (const tx of transactions) {
    if (tx.type === 'income') income += transactionUSD(tx)
    if (tx.type === 'expense') expenses += transactionUSD(tx)
  }
  return { income, expenses, net: income - expenses }
}

export function totalsForMonth(transactions: Transaction[], month: string) {
  return totalsFor(transactions.filter((tx) => monthOf(tx.date) === month))
}

export function monthTransactions(transactions: Transaction[], month: string) {
  return transactions.filter((tx) => monthOf(tx.date) === month)
}

export function categorySpendUSD(transactions: Transaction[], categoryId: string, month?: string) {
  return transactions
    .filter(
      (tx) =>
        tx.type === 'expense' &&
        tx.categoryId === categoryId &&
        (!month || monthOf(tx.date) === month),
    )
    .reduce((sum, tx) => sum + transactionUSD(tx), 0)
}

export function categoryIncomeUSD(transactions: Transaction[], categoryId: string, month?: string) {
  return transactions
    .filter(
      (tx) =>
        tx.type === 'income' &&
        tx.categoryId === categoryId &&
        (!month || monthOf(tx.date) === month),
    )
    .reduce((sum, tx) => sum + transactionUSD(tx), 0)
}

export interface BudgetStat {
  budgetId: string
  categoryId: string
  limit: number
  spent: number
  remaining: number
  ratio: number
}

export function budgetStats(
  budgets: { id: string; categoryId: string; month: string; limit: number }[],
  transactions: Transaction[],
  month: string,
) {
  const rows: BudgetStat[] = budgets
    .filter((budget) => budget.month === month)
    .map((budget) => {
      const spent = categorySpendUSD(transactions, budget.categoryId, month)
      return {
        budgetId: budget.id,
        categoryId: budget.categoryId,
        limit: budget.limit,
        spent,
        remaining: budget.limit - spent,
        ratio: budget.limit > 0 ? spent / budget.limit : 0,
      }
    })
  return {
    rows,
    limit: rows.reduce((sum, row) => sum + row.limit, 0),
    spent: rows.reduce((sum, row) => sum + row.spent, 0),
    remaining: rows.reduce((sum, row) => sum + row.remaining, 0),
  }
}

export function spendingByCategory(transactions: Transaction[], month: string) {
  const totals = new Map<string, number>()
  for (const tx of transactions) {
    if (tx.type !== 'expense' || monthOf(tx.date) !== month) continue
    totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + transactionUSD(tx))
  }
  return [...totals.entries()]
    .map(([categoryId, amount]) => ({ categoryId, amount }))
    .sort((a, b) => b.amount - a.amount)
}

export function dailySpending(transactions: Transaction[], month: string) {
  const days = new Map<number, { amount: number; count: number }>()
  for (const tx of transactions) {
    if (tx.type !== 'expense' || monthOf(tx.date) !== month) continue
    const day = Number(tx.date.slice(8, 10))
    const current = days.get(day) ?? { amount: 0, count: 0 }
    current.amount += transactionUSD(tx)
    current.count += 1
    days.set(day, current)
  }
  return days
}

export function cumulativeSpending(
  transactions: Transaction[],
  month: string,
  throughDay = daysInMonth(month),
) {
  const days = dailySpending(transactions, month)
  const values: number[] = []
  let running = 0
  for (let day = 1; day <= throughDay; day += 1) {
    running += days.get(day)?.amount ?? 0
    values.push(running)
  }
  return values
}

export function accountsTotalUSD(accounts: { balance: number; currency: 'USD' | 'EUR' }[]) {
  return accounts.reduce((sum, account) => sum + toUSD(account.balance, account.currency), 0)
}

export function transactionCountForAccount(transactions: Transaction[], accountId: string) {
  return transactions.filter((tx) => tx.accountId === accountId || tx.toAccountId === accountId)
    .length
}
