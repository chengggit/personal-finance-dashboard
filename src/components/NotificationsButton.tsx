import { useMemo, useRef, useState } from 'react'
import { Bell, PiggyBank, Trash2, TriangleAlert, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { cn } from '@/lib/utils'
import { useDismiss } from '../hooks/useDismiss'
import { useApp } from '../store'
import { useFormat } from '../lib/useFormat'
import { budgetStats } from '../lib/calc'
import { CURRENT_MONTH } from '../lib/format'

const DISMISSED_KEY = 'finance-dismissed-notices'

function loadDismissed(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

interface Notice {
  id: string
  icon: LucideIcon
  tone: 'warning' | 'positive'
  title: string
  meta: string
  path: string
}

/**
 * Notifications bell for the top bar. Alerts are derived from the workspace —
 * budgets near their cap and savings goals making progress — so they follow
 * the data rather than a fixed demo list. Cleared alerts are remembered per
 * device; a change in the underlying figure produces a new notice.
 */
export function NotificationsButton() {
  const {
    state: { budgets, transactions, goals, categories },
  } = useApp()
  const fmt = useFormat()
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState<string[]>([])
  const [dismissed, setDismissed] = useState<string[]>(loadDismissed)
  const wrapRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  useDismiss(wrapRef, () => setOpen(false), open)

  const notices = useMemo<Notice[]>(() => {
    const items: Notice[] = []
    const categoryName = new Map(categories.map((category) => [category.id, category.name]))
    const stats = budgetStats(budgets, transactions, CURRENT_MONTH)

    stats.rows
      .filter((row) => row.limit > 0 && row.ratio >= 0.85)
      .sort((a, b) => b.ratio - a.ratio)
      .slice(0, 3)
      .forEach((row) => {
        const percent = Math.round(row.ratio * 100)
        // A 5% bucket in the id re-notifies when the figure moves meaningfully.
        const bucket = Math.min(Math.floor(row.ratio * 20), 20)
        items.push({
          id: `budget:${row.budgetId}:${bucket}`,
          icon: TriangleAlert,
          tone: 'warning',
          title:
            row.ratio >= 1
              ? `${categoryName.get(row.categoryId) ?? 'A category'} is over budget`
              : `${categoryName.get(row.categoryId) ?? 'A category'} is at ${percent}% of its budget`,
          meta: `${fmt.money(row.spent)} of ${fmt.money(row.limit)} this month`,
          path: '/plan?tab=budgets',
        })
      })

    goals
      .filter((goal) => goal.target > 0)
      .map((goal) => ({ goal, progress: goal.saved / goal.target }))
      .filter((row) => row.progress >= 0.7)
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 3)
      .forEach(({ goal, progress }) => {
        const complete = progress >= 1
        const bucket = complete ? 'done' : Math.floor(progress * 20)
        items.push({
          id: `goal:${goal.id}:${bucket}`,
          icon: PiggyBank,
          tone: 'positive',
          title: complete
            ? `${goal.name} is fully funded`
            : `${goal.name} has passed ${Math.round(progress * 100)}%`,
          meta: `${fmt.money(goal.saved)} of ${fmt.money(goal.target)}`,
          path: '/plan?tab=savings',
        })
      })

    return items.filter((item) => !dismissed.includes(item.id)).slice(0, 5)
  }, [budgets, transactions, goals, categories, dismissed, fmt])

  const unread = notices.filter((item) => !read.includes(item.id)).length

  const clearAll = () => {
    const ids = notices.map((item) => item.id)
    const next = [...new Set([...dismissed, ...ids])]
    setDismissed(next)
    setRead((current) => [...new Set([...current, ...ids])])
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next))
    } catch {
      // Storage may be unavailable; the panel stays clear for this session.
    }
  }

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        className={cn(
          'relative grid h-[38px] w-[38px] flex-none place-items-center rounded-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
          open && 'bg-muted text-foreground',
        )}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((current) => !current)}
      >
        <Bell size={17} strokeWidth={1.7} aria-hidden />
        {unread > 0 ? (
          <span
            className="absolute top-2 right-[9px] h-[5px] w-[5px] rounded-full border-[1.5px] border-background bg-[var(--expense)]"
            aria-hidden
          />
        ) : null}
      </button>
      {open ? (
        <div
          className="absolute top-[calc(100%+8px)] right-0 z-[55] w-[370px] overflow-hidden rounded-[18px] border border-border bg-card shadow-[var(--shadow-pop)] max-[760px]:fixed max-[760px]:top-[66px] max-[760px]:right-3 max-[760px]:left-3 max-[760px]:w-auto max-[560px]:right-2 max-[560px]:left-2"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border px-[18px] pt-4 pb-[13px]">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {unread > 0 ? `${unread} unread` : 'You are all caught up'}
              </p>
            </div>
            <div className="flex flex-none items-center gap-1.5">
              <button
                type="button"
                className="inline-flex flex-none items-center gap-1 py-0.5 text-[12px] font-medium whitespace-nowrap text-ink-2 transition-colors hover:text-foreground hover:underline hover:underline-offset-[3px] disabled:text-faint disabled:no-underline disabled:hover:text-faint"
                onClick={() => setRead(notices.map((item) => item.id))}
                disabled={unread === 0}
              >
                Mark all read
              </button>
              <button
                type="button"
                aria-label="Clear all notifications"
                title="Clear all"
                className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                onClick={clearAll}
                disabled={notices.length === 0}
              >
                <Trash2 size={14} strokeWidth={1.8} aria-hidden />
              </button>
            </div>
          </div>
          <div className="flex flex-col">
            {notices.length === 0 ? (
              <p className="px-[18px] py-9 text-center text-[12px] leading-relaxed text-muted-foreground">
                No notifications right now.
              </p>
            ) : (
              notices.map((item) => {
                const Icon = item.icon
                const isRead = read.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={cn(
                      'flex w-full items-start gap-3 border-b border-border bg-transparent px-[18px] py-[13px] text-left transition-colors last:border-b-0 hover:bg-muted',
                      isRead && 'opacity-[0.62]',
                    )}
                    onClick={() => {
                      setRead((current) =>
                        current.includes(item.id) ? current : [...current, item.id],
                      )
                      setOpen(false)
                      navigate(item.path)
                    }}
                  >
                    <span
                      className={cn(
                        'grid h-[34px] w-[34px] flex-none place-items-center rounded-[11px] bg-muted text-ink-2',
                        item.tone === 'warning' && 'bg-[var(--warning-soft)] text-warning',
                      )}
                    >
                      <Icon size={15} strokeWidth={1.7} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-sm leading-[1.4] font-medium text-foreground">
                        {item.title}
                      </strong>
                      <span className="mt-0.5 block text-[12px] text-muted-foreground tabular-nums">
                        {item.meta}
                      </span>
                    </span>
                    {!isRead ? (
                      <i
                        className="mt-[5px] h-[5px] w-[5px] flex-none rounded-full bg-[var(--expense)]"
                        aria-hidden
                      />
                    ) : null}
                  </button>
                )
              })
            )}
          </div>
          <button
            type="button"
            className="w-full px-[18px] py-3 text-left text-[12px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={() => {
              setOpen(false)
              navigate('/settings')
            }}
          >
            Notification settings
          </button>
        </div>
      ) : null}
    </div>
  )
}
