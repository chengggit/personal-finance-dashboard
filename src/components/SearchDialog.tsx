import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeftRight,
  ArrowRight,
  ChartNoAxesCombined,
  Landmark,
  LayoutDashboard,
  PiggyBank,
  Plus,
  Search,
  Settings,
  Tags,
  Wallet,
  type LucideIcon as LucideIconType,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useUI } from '../ui'
import { useApp } from '../store'
import { iconFor } from '../lib/icons'
import { formatDate, monthOf } from '../lib/format'
import { cn } from '@/lib/utils'

interface Result {
  id: string
  label: string
  hint: string
  icon: LucideIconType
  color?: string
  group: 'Pages' | 'Actions' | 'Transactions'
  run: () => void
}

const pages: Array<{ label: string; path: string; icon: LucideIconType }> = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Transactions', path: '/transactions', icon: ArrowLeftRight },
  { label: 'Plan', path: '/plan', icon: Wallet },
  { label: 'Budgets', path: '/plan?tab=budgets', icon: Wallet },
  { label: 'Savings', path: '/plan?tab=savings', icon: PiggyBank },
  { label: 'Analytics', path: '/analytics', icon: ChartNoAxesCombined },
  { label: 'Accounts', path: '/accounts', icon: Landmark },
  { label: 'Categories', path: '/plan?tab=categories', icon: Tags },
  { label: 'Settings', path: '/settings', icon: Settings },
]

const kbdClass =
  'rounded-[7px] border border-border bg-muted px-[7px] py-[3px] font-sans text-[10px] font-medium text-faint'

export function SearchDialog() {
  const { searchOpen, closeSearch, openTransaction } = useUI()
  const {
    state: { transactions, categories, accounts, settings },
  } = useApp()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!searchOpen) return undefined
    returnFocusRef.current = document.activeElement as HTMLElement | null
    setQuery('')
    setActive(0)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = previousOverflow
      returnFocusRef.current?.focus?.()
    }
  }, [searchOpen])

  useEffect(() => {
    if (!searchOpen) return undefined
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeSearch()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [closeSearch, searchOpen])

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const accountById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  )

  const results = useMemo<Result[]>(() => {
    const needle = query.trim().toLowerCase()

    const pageResults = pages
      .filter((page) => !needle || page.label.toLowerCase().includes(needle))
      .map<Result>((page) => ({
        id: `page-${page.path}`,
        label: page.label,
        hint: 'Go to page',
        icon: page.icon,
        group: 'Pages',
        run: () => {
          navigate(page.path)
          closeSearch()
        },
      }))

    const actionResults: Result[] = needle
      ? [
          {
            id: 'action-add',
            label: 'Add a transaction',
            hint: 'Expense, income, or transfer',
            icon: Plus,
            group: 'Actions' as const,
            run: () => {
              closeSearch()
              openTransaction()
            },
          },
        ].filter((item) => item.label.toLowerCase().includes(needle))
      : [
          {
            id: 'action-add',
            label: 'Add a transaction',
            hint: 'Expense, income, or transfer',
            icon: Plus,
            group: 'Actions' as const,
            run: () => {
              closeSearch()
              openTransaction()
            },
          },
        ]

    const transactionResults = transactions
      .filter((transaction) => {
        if (!needle) return monthOf(transaction.date) === '2026-12'
        const category = categoryById.get(transaction.categoryId)
        const account = accountById.get(transaction.accountId)
        return [
          transaction.description,
          transaction.note ?? '',
          category?.name ?? '',
          account?.name ?? '',
          transaction.receipt ? 'receipt' : '',
          ...(transaction.receipt?.items?.map((item) => item.name) ?? []),
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      })
      .slice(0, needle ? 6 : 4)
      .map<Result>((transaction) => {
        const category = categoryById.get(transaction.categoryId)
        const account = accountById.get(transaction.accountId)
        return {
          id: transaction.id,
          label: transaction.description,
          hint: `${category?.name ?? 'Transfer'} · ${
            account?.name ?? 'Account'
          } · ${formatDate(transaction.date, settings.dateFormat)}`,
          icon: iconFor(category?.icon ?? 'ArrowLeftRight'),
          color: category?.color,
          group: 'Transactions' as const,
          run: () => {
            closeSearch()
            openTransaction(transaction)
          },
        }
      })

    return [...pageResults, ...actionResults, ...transactionResults]
  }, [
    accountById,
    categoryById,
    closeSearch,
    navigate,
    openTransaction,
    query,
    settings.dateFormat,
    transactions,
  ])

  useEffect(() => {
    setActive(0)
  }, [query])

  useEffect(() => {
    if (!searchOpen) return
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    node?.scrollIntoView({ block: 'nearest' })
  }, [active, searchOpen])

  if (!searchOpen) return null

  const grouped = (['Pages', 'Actions', 'Transactions'] as const)
    .map((group) => ({
      group,
      items: results.filter((result) => result.group === group),
    }))
    .filter((section) => section.items.length > 0)

  const runAt = (index: number) => {
    const result = results[index]
    if (result) result.run()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-[rgba(10,12,17,0.4)] px-4 pt-[8vh] pb-4 min-[761px]:pt-[12vh] dark:bg-[rgba(0,0,0,0.64)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeSearch()
      }}
    >
      <div
        className="w-[min(640px,100%)] [animation:pop-in_0.17s_ease_both] overflow-hidden rounded-[22px] border border-border bg-card shadow-[var(--shadow-modal)]"
        role="dialog"
        aria-modal="true"
        aria-label="Search"
      >
        <div className="flex h-[62px] items-center gap-3 border-b border-border px-[18px] text-muted-foreground">
          <Search size={18} strokeWidth={1.7} aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages and transactions"
            aria-label="Search pages and transactions"
            aria-controls="search-results"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-faint"
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActive((current) => (results.length ? (current + 1) % results.length : 0))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActive((current) =>
                  results.length ? (current - 1 + results.length) % results.length : 0,
                )
              } else if (event.key === 'Enter') {
                event.preventDefault()
                runAt(active)
              } else if (event.key === 'Escape') {
                closeSearch()
              }
            }}
          />
          <kbd className={kbdClass}>esc</kbd>
        </div>

        <div
          className="max-h-[min(430px,55vh)] overflow-y-auto p-2.5"
          ref={listRef}
          id="search-results"
        >
          {grouped.length ? (
            grouped.map((section) => (
              <div key={section.group}>
                <p className="px-2.5 pt-2.5 pb-1.5 text-[12px] font-medium text-muted-foreground">
                  {section.group}
                </p>
                {section.items.map((result) => {
                  const index = results.indexOf(result)
                  const Icon = result.icon
                  const isActive = active === index
                  return (
                    <button
                      type="button"
                      key={result.id}
                      data-index={index}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-[12px] px-2.5 py-[9px] text-left transition-colors',
                        isActive && 'bg-muted',
                      )}
                      onMouseEnter={() => setActive(index)}
                      onClick={result.run}
                    >
                      <span
                        className="grid h-9 w-9 flex-none place-items-center rounded-[11px] bg-muted text-muted-foreground"
                        style={
                          result.color
                            ? {
                                color: result.color,
                                background: `color-mix(in srgb, ${result.color} 12%, var(--surface))`,
                              }
                            : undefined
                        }
                      >
                        <Icon size={16} strokeWidth={1.7} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-sm font-medium text-foreground">
                          {result.label}
                        </strong>
                        <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                          {result.hint}
                        </span>
                      </span>
                      <ArrowRight
                        size={14}
                        strokeWidth={1.7}
                        className={cn(
                          'flex-none text-faint opacity-0 transition-opacity',
                          isActive && 'opacity-100',
                        )}
                        aria-hidden
                      />
                    </button>
                  )
                })}
              </div>
            ))
          ) : (
            <div className="px-5 py-10 text-center">
              <p className="text-[12px] text-ink-2">No matches for “{query}”.</p>
              <span className="mt-[3px] block text-[12px] text-muted-foreground">
                Try a page name, merchant, or account.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-[18px] border-t border-border px-4 py-2.5 text-[12px] text-faint max-[560px]:gap-2.5">
          <span className="inline-flex items-center gap-[3px]">
            <kbd className={kbdClass}>↑</kbd>
            <kbd className={kbdClass}>↓</kbd> to navigate
          </span>
          <span className="inline-flex items-center gap-[3px]">
            <kbd className={kbdClass}>↵</kbd> to open
          </span>
          <span className="inline-flex items-center gap-[3px] max-[560px]:hidden">
            <kbd className={kbdClass}>esc</kbd> to close
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
