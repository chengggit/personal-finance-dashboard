import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Trash2,
  Pencil,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Button, Card, EmptyState, Input, Select, ConfirmDialog } from '@/components/ui'
import { cn } from '@/lib/utils'

import { ActionMenu } from '../components/ActionMenu'
import { CategoryLabel, CategoryMark, ReceiptMark, TxAmount, TypeMark } from '../components/finance'
import { useApp } from '../store'
import { useUI } from '../ui'
import { useFormat } from '../lib/useFormat'
import { CURRENT_MONTH, TODAY, formatMonth, monthOf, shiftMonth } from '../lib/format'
import { totalsFor } from '../lib/calc'

const PAGE_SIZE = 10

type TypeFilter = 'all' | 'expense' | 'income' | 'transfer'
type DateFilter = 'this-month' | 'last-month' | 'last-30' | 'this-year' | 'all'

// No text-align here: alignment is set per column, otherwise tailwind-merge
// would keep `text-left` and override the right-aligned Amount/Actions headers.
// No first:/last: padding here: `first:pl-*` has a pseudo-class specificity
// that would beat later media-query padding. Edge cells set it explicitly.
// Symmetric vertical padding: pt matches the pb so the header sits centred
// between the filter bar above and its own rule below.
const thClass = 'px-2.5 pt-3 pb-3 text-sm font-medium whitespace-nowrap text-ink-2'
// Hover tint lives on the cells, not the row: a <tr> cannot clip to a radius,
// so first/last cells round the ends of the highlighted row.
const tdClass =
  'px-2.5 py-[14px] align-middle text-sm first:pl-3 last:pr-3 min-[1181px]:group-hover:bg-[var(--surface-2)] max-[1180px]:border-0 max-[1180px]:bg-transparent max-[1180px]:p-0'
// Fixed layout with explicit widths: percentages would still stretch the
// columns unevenly, leaving the Amount far from the card edge. Description
// takes the remaining space; the hover-only actions column stays small.
const colClass = {
  category: 'min-[1181px]:w-[150px]',
  account: 'min-[1181px]:w-[180px]',
  date: 'min-[1181px]:w-[130px]',
  amount: 'min-[1181px]:w-[140px]',
  actions: 'min-[1181px]:w-[52px]',
}

export default function Transactions() {
  const {
    state: { transactions, categories, accounts },
    deleteTransaction,
    notify,
  } = useApp()
  const { openTransaction } = useUI()
  const fmt = useFormat()
  const [params] = useSearchParams()

  const [query, setQuery] = useState(params.get('q') ?? '')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [accountFilter, setAccountFilter] = useState(params.get('account') ?? 'all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('this-month')
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const accountById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  )

  useEffect(() => {
    setPage(1)
  }, [query, typeFilter, categoryFilter, accountFilter, dateFilter])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    // Stable date-only sort keeps the bootstrap order (created_at DESC, id)
    // within a date, so the most recently added entries appear at the top
    // instead of being shuffled by random UUID tie-breaks.
    return transactions
      .filter((transaction) => {
        if (typeFilter !== 'all' && transaction.type !== typeFilter) return false
        if (categoryFilter !== 'all' && transaction.categoryId !== categoryFilter) {
          return false
        }
        if (
          accountFilter !== 'all' &&
          transaction.accountId !== accountFilter &&
          transaction.toAccountId !== accountFilter
        ) {
          return false
        }
        if (dateFilter === 'this-month' && monthOf(transaction.date) !== CURRENT_MONTH) {
          return false
        }
        if (
          dateFilter === 'last-month' &&
          monthOf(transaction.date) !== shiftMonth(CURRENT_MONTH, -1)
        ) {
          return false
        }
        if (dateFilter === 'this-year' && !transaction.date.startsWith('2026')) {
          return false
        }
        if (dateFilter === 'last-30') {
          const from = '2026-11-14'
          if (transaction.date < from || transaction.date > TODAY) return false
        }
        if (needle) {
          const category = categoryById.get(transaction.categoryId)
          const account = accountById.get(transaction.accountId)
          const haystack = [
            transaction.description,
            transaction.note ?? '',
            category?.name ?? 'transfer',
            account?.name ?? '',
            String(transaction.amount),
            transaction.receipt ? 'receipt' : '',
            ...(transaction.receipt?.items?.map((item) => item.name) ?? []),
          ]
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(needle)) return false
        }
        return true
      })
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [
    accountById,
    accountFilter,
    categoryById,
    categoryFilter,
    dateFilter,
    query,
    transactions,
    typeFilter,
  ])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const viewTotals = totalsFor(filtered)
  const periodLabel =
    dateFilter === 'this-month'
      ? formatMonth(CURRENT_MONTH)
      : dateFilter === 'last-month'
        ? formatMonth(shiftMonth(CURRENT_MONTH, -1))
        : dateFilter === 'this-year'
          ? '2026'
          : dateFilter === 'last-30'
            ? 'Last 30 days'
            : 'All time'

  const hasFilters =
    query.trim().length > 0 ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    accountFilter !== 'all' ||
    dateFilter !== 'this-month'

  const resetFilters = () => {
    setQuery('')
    setTypeFilter('all')
    setCategoryFilter('all')
    setAccountFilter('all')
    setDateFilter('this-month')
  }

  const target = deleteTarget
    ? transactions.find((transaction) => transaction.id === deleteTarget)
    : null

  return (
    <div className="transactions-page mx-auto w-full max-w-[1500px] [animation:page-in_0.24s_ease_both] px-[18px] pt-[18px] pb-14 min-[761px]:px-[30px] min-[761px]:pt-5 min-[761px]:pb-[72px] min-[901px]:pt-[28px] min-[1281px]:px-9 min-[1281px]:pt-[30px] min-[1281px]:pb-20">
      <PageHeader
        title="Transactions"
        subtitle="Search, filter, and update every movement across your accounts."
        actions={
          <Button
            className="h-10 px-4 text-[12px] font-medium max-[760px]:flex-1"
            onClick={() => openTransaction()}
          >
            <Plus />
            Add transaction
          </Button>
        }
      />

      <div className="-mt-1.5 mb-5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span className="text-xs font-medium text-foreground">{periodLabel}</span>
        <span>{filtered.length} records</span>
        <span className="hidden h-[14px] w-px bg-[var(--line-strong)] min-[761px]:block" />
        <span>
          In{' '}
          <strong className="font-medium text-ink-2 tabular-nums">
            {fmt.money(viewTotals.income)}
          </strong>
        </span>
        <span>
          Out{' '}
          <strong className="font-medium text-ink-2 tabular-nums">
            {fmt.money(viewTotals.expenses)}
          </strong>
        </span>
        <span>
          Net{' '}
          <strong className="font-medium text-ink-2 tabular-nums">
            {fmt.signed(viewTotals.net)}
          </strong>
        </span>
      </div>

      <Card className="rounded-[20px] px-[14px] py-[14px] min-[761px]:px-6 min-[761px]:py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[170px] flex-[1_1_280px] max-[760px]:flex-[1_1_100%]">
            <Search
              size={15}
              strokeWidth={1.8}
              aria-hidden
              className="absolute top-1/2 left-[13px] z-10 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search transactions"
              aria-label="Search transactions"
              className="pl-[38px]"
            />
          </div>
          <Select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
            className="max-[760px]:flex-[1_1_140px] max-[560px]:flex-[1_1_45%]"
            options={[
              { value: 'all', label: 'All types' },
              { value: 'expense', label: 'Expenses' },
              { value: 'income', label: 'Income' },
              { value: 'transfer', label: 'Transfers' },
            ]}
          />
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="max-[760px]:flex-[1_1_140px] max-[560px]:flex-[1_1_45%]"
            options={[
              { value: 'all', label: 'All categories' },
              ...categories.map((category) => ({
                value: category.id,
                label: category.name,
              })),
            ]}
          />
          <Select
            aria-label="Filter by account"
            value={accountFilter}
            onChange={(event) => setAccountFilter(event.target.value)}
            className="max-[760px]:flex-[1_1_140px] max-[560px]:flex-[1_1_45%]"
            options={[
              { value: 'all', label: 'All accounts' },
              ...accounts.map((account) => ({
                value: account.id,
                label: account.name,
              })),
            ]}
          />
          <Select
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value as DateFilter)}
            className="max-[760px]:flex-[1_1_140px] max-[560px]:flex-[1_1_45%]"
            options={[
              { value: 'this-month', label: 'This month' },
              { value: 'last-month', label: 'Last month' },
              { value: 'last-30', label: 'Last 30 days' },
              { value: 'this-year', label: 'This year' },
              { value: 'all', label: 'All time' },
            ]}
          />
          {hasFilters ? (
            <button
              type="button"
              className="ml-1 inline-flex items-center gap-1 py-0.5 text-xs font-medium text-ink-2 transition-colors hover:text-foreground hover:underline hover:underline-offset-[3px]"
              onClick={resetFilters}
            >
              Reset
            </button>
          ) : null}
        </div>
      </Card>

      <Card className="mt-5 flex min-w-0 flex-col rounded-[20px]">
        {visible.length ? (
          // Same horizontal inset as the filter bar and footer so header text
          // lines up with the controls above and the pager below.
          <div className="w-full overflow-x-auto px-[14px] pt-2 max-[1180px]:overflow-visible min-[761px]:px-6">
            <table className="w-full min-w-[720px] border-collapse text-left max-[1180px]:min-w-0 min-[1181px]:table-fixed">
              <thead className="max-[1180px]:hidden">
                <tr className="border-b border-border">
                  {/* Indented past the row's category icon (28px + 12px
                      gap) so the header lines up with the description text. */}
                  <th className={cn(thClass, 'pl-3 text-left min-[1181px]:pl-[52px]')}>
                    Description
                  </th>
                  <th className={cn(thClass, colClass.category, 'text-left')}>Category</th>
                  <th className={cn(thClass, colClass.account, 'text-left')}>Account</th>
                  <th className={cn(thClass, colClass.date, 'text-left')}>Date</th>
                  <th className={cn(thClass, colClass.amount, 'text-right')}>Amount</th>
                  <th className={cn(thClass, colClass.actions, 'pr-3 text-right')}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((transaction) => {
                  const category = categoryById.get(transaction.categoryId)
                  const account = accountById.get(transaction.accountId)
                  const toAccount = transaction.toAccountId
                    ? accountById.get(transaction.toAccountId)
                    : null
                  // No per-row divider on desktop: only the header rule
                  // separates the labels from the body. The stacked mobile
                  // layout keeps a divider so rows don't run together.
                  return (
                    <tr
                      key={transaction.id}
                      className="group transition-colors max-[1180px]:grid max-[1180px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)_auto_auto] max-[1180px]:items-center max-[1180px]:gap-x-[11px] max-[1180px]:gap-y-[7px] max-[1180px]:border-b max-[1180px]:border-border max-[1180px]:py-[14px] max-[1180px]:last:border-b-0 max-[1180px]:hover:bg-transparent"
                    >
                      <td
                        className={cn(
                          tdClass,
                          'rounded-l-[10px] max-[1180px]:col-[1/4] max-[1180px]:row-start-1 max-[1180px]:min-w-0',
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {transaction.type === 'transfer' ? (
                            <TypeMark type={transaction.type} />
                          ) : (
                            <CategoryMark category={category} size={28} />
                          )}
                          <div className="min-w-0">
                            <span className="flex min-w-0 items-center gap-1.5">
                              <span className="min-w-0 truncate text-sm leading-[1.35] font-medium tracking-[-0.005em] text-foreground max-[1180px]:max-w-none">
                                {transaction.description}
                              </span>
                              <ReceiptMark transaction={transaction} />
                            </span>
                            <span className="mt-0.5 block truncate text-sm leading-[1.35] text-muted-foreground max-[1180px]:max-w-none">
                              {transaction.note ??
                                (transaction.type === 'transfer'
                                  ? 'Transfer between accounts'
                                  : category?.name)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          'max-[1180px]:col-start-1 max-[1180px]:row-start-2 max-[1180px]:overflow-hidden max-[1180px]:text-[12px] max-[1180px]:text-ellipsis max-[1180px]:whitespace-nowrap',
                        )}
                      >
                        {transaction.type === 'transfer' ? (
                          <span className="inline-flex items-center text-sm whitespace-nowrap text-ink-2 max-[1180px]:text-[12px]">
                            Transfer
                          </span>
                        ) : (
                          <CategoryLabel
                            category={category}
                            dot={false}
                            className="text-sm whitespace-nowrap max-[1180px]:text-[12px]"
                          />
                        )}
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          'whitespace-nowrap text-muted-foreground max-[1180px]:col-start-2 max-[1180px]:row-start-2 max-[1180px]:overflow-hidden max-[1180px]:text-[12px] max-[1180px]:text-ellipsis',
                        )}
                      >
                        {account?.name ?? 'Closed account'}
                        {toAccount ? ` → ${toAccount.name}` : ''}
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          'whitespace-nowrap text-muted-foreground tabular-nums max-[1180px]:col-start-3 max-[1180px]:row-start-2 max-[1180px]:overflow-hidden max-[1180px]:text-[12px] max-[1180px]:text-ellipsis',
                        )}
                      >
                        {fmt.date(transaction.date)}
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          'text-right max-[1180px]:col-start-4 max-[1180px]:row-start-1 max-[1180px]:text-right',
                        )}
                      >
                        <TxAmount transaction={transaction} className="text-sm font-medium" />
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          // The menu button stays visible (subtle) so the right
                          // gutter reads as intentional instead of empty.
                          'rounded-r-[10px] text-right max-[1180px]:col-start-4 max-[1180px]:row-start-2 max-[1180px]:w-auto max-[1180px]:justify-self-end max-[1180px]:rounded-none min-[1181px]:[&>button]:opacity-60 min-[1181px]:group-focus-within:[&>button]:opacity-100 min-[1181px]:group-hover:[&>button]:opacity-100',
                        )}
                      >
                        <ActionMenu
                          label={`Actions for ${transaction.description}`}
                          items={[
                            {
                              label: 'Edit transaction',
                              icon: Pencil,
                              onSelect: () => openTransaction(transaction),
                            },
                            {
                              label: 'Delete',
                              icon: Trash2,
                              danger: true,
                              onSelect: () => setDeleteTarget(transaction.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={ArrowLeftRight}
            title="No transactions found"
            description="Try a broader date range or clear the active filters."
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => openTransaction()}>
                  <Plus />
                  Add transaction
                </Button>
              )
            }
          />
        )}

        {/* Divider is inset with the padding so it stops at the content
            edges instead of running into the card corners. */}
        <div className="px-[14px] pb-3 min-[761px]:px-6 min-[761px]:pb-[14px]">
          <div className="flex items-center justify-between gap-4 border-t border-border pt-3 text-sm text-muted-foreground min-[761px]:pt-[14px]">
            <span>
              {filtered.length
                ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(
                    currentPage * PAGE_SIZE,
                    filtered.length,
                  )} of ${filtered.length}`
                : 'No records'}
            </span>
            <div className="flex items-center gap-[5px]">
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-[30px] rounded-[9px] max-[760px]:h-[34px] max-[760px]:w-[34px]"
                aria-label="Previous page"
                disabled={currentPage <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft size={15} strokeWidth={1.8} />
              </Button>
              <span className="min-w-[48px] text-center text-[12px] tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-[30px] w-[30px] rounded-[9px] max-[760px]:h-[34px] max-[760px]:w-[34px]"
                aria-label="Next page"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                <ChevronRight size={15} strokeWidth={1.8} />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(target)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!target) return
          deleteTransaction(target.id)
          notify('Transaction deleted')
        }}
        title="Delete this transaction?"
        description={
          target
            ? `“${target.description}” will be removed and the related account balance will be restored.`
            : ''
        }
        confirmLabel="Delete transaction"
      />
    </div>
  )
}
