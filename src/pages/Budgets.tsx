import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { Button, Card, EmptyState, Progress, Select, ConfirmDialog } from '@/components/ui'
import { cn } from '@/lib/utils'

import { ActionMenu } from '../components/ActionMenu'
import { CategoryMark } from '../components/finance'
import { BudgetModal } from '../components/BudgetModal'
import { useApp } from '../store'
import { useFormat } from '../lib/useFormat'
import { CURRENT_MONTH, daysInMonth, formatMonth, monthRange } from '../lib/format'
import { budgetStats } from '../lib/calc'
import type { Budget } from '../types'

const MONTH_OPTIONS = monthRange()

const microClass = 'font-sans text-xs font-medium tracking-[0.01em] text-muted-foreground'
const monthNavButtonClass =
  'h-[30px] w-[30px] rounded-[9px] max-[760px]:h-[34px] max-[760px]:w-[34px]'

export default function Budgets() {
  const {
    state: { budgets, transactions, categories },
    deleteBudget,
    notify,
  } = useApp()
  const fmt = useFormat()
  const [month, setMonth] = useState(CURRENT_MONTH)
  const [editor, setEditor] = useState<{
    open: boolean
    budget: Budget | null
  }>({ open: false, budget: null })
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null)

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const stats = useMemo(
    () => budgetStats(budgets, transactions, month),
    [budgets, transactions, month],
  )
  const rows = useMemo(
    () =>
      stats.rows
        .flatMap((row) => {
          const category = categoryById.get(row.categoryId)
          return category ? [{ ...row, category }] : []
        })
        .sort((a, b) => b.ratio - a.ratio),
    [stats.rows, categoryById],
  )

  const overallRatio = stats.limit > 0 ? stats.spent / stats.limit : 0
  const overallTone = overallRatio >= 1 ? 'danger' : overallRatio >= 0.85 ? 'warning' : 'neutral'
  const isCurrent = month === CURRENT_MONTH
  const days = daysInMonth(month)
  const daysLeft = isCurrent ? Math.max(0, days - 13) : month > CURRENT_MONTH ? days : 0
  const dailyAllowance = daysLeft > 0 ? Math.max(0, stats.remaining) / daysLeft : null
  const monthIndex = MONTH_OPTIONS.indexOf(month)

  const canAdd = categories.some(
    (category) =>
      category.type === 'expense' &&
      !budgets.some((budget) => budget.month === month && budget.categoryId === category.id),
  )

  return (
    <>
      <PageHeader
        title="Budgets"
        subtitle="Set limits and see how this month is tracking."
        actions={
          <Button
            className="h-10 px-4 text-[12px] font-medium max-[760px]:flex-1"
            onClick={() => setEditor({ open: true, budget: null })}
            disabled={!canAdd}
            title={canAdd ? undefined : 'Every expense category already has a budget this month'}
          >
            <Plus />
            New budget
          </Button>
        }
      />

      <div className="-mt-1.5 mb-5 flex flex-wrap items-center justify-between gap-3.5 max-[760px]:mt-0">
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            className={monthNavButtonClass}
            aria-label="Previous month"
            disabled={monthIndex <= 0}
            onClick={() => setMonth(MONTH_OPTIONS[Math.max(0, monthIndex - 1)])}
          >
            <ChevronLeft size={15} strokeWidth={1.8} />
          </Button>
          <Select
            aria-label="Select budget month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            options={MONTH_OPTIONS.map((item) => ({
              value: item,
              label: formatMonth(item),
            }))}
          />
          <Button
            variant="ghost"
            size="icon"
            className={monthNavButtonClass}
            aria-label="Next month"
            disabled={monthIndex >= MONTH_OPTIONS.length - 1}
            onClick={() =>
              setMonth(MONTH_OPTIONS[Math.min(MONTH_OPTIONS.length - 1, monthIndex + 1)])
            }
          >
            <ChevronRight size={15} strokeWidth={1.8} />
          </Button>
        </div>
        <span className="text-xs text-muted-foreground">
          {isCurrent
            ? `${daysLeft} days left in the month`
            : month > CURRENT_MONTH
              ? 'Upcoming month'
              : 'Closed month'}
        </span>
      </div>

      {rows.length ? (
        <>
          <Card className="grid grid-cols-1 gap-[22px] rounded-[20px] p-6 min-[761px]:p-8 min-[1181px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] min-[1181px]:gap-8">
            <div className="min-w-0">
              <span className={microClass}>Spent this month</span>
              <p className="mt-2.5 mb-4 flex flex-wrap items-baseline gap-2">
                <strong className="font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.018em] text-foreground tabular-nums">
                  {fmt.money(stats.spent)}
                </strong>
                <span className="text-[12px] text-muted-foreground tabular-nums">
                  of {fmt.money(stats.limit)}
                </span>
              </p>
              <Progress value={overallRatio} tone={overallTone} label="Total budget used" />
              <div className="mt-2.5 flex items-center justify-between gap-4 text-xs text-muted-foreground">
                <span>{Math.round(overallRatio * 100)}% used</span>
                <span className="tabular-nums">
                  {stats.remaining >= 0
                    ? `${fmt.money(stats.remaining)} remaining`
                    : `${fmt.money(Math.abs(stats.remaining))} over budget`}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-6 self-center max-[1180px]:border-t max-[1180px]:border-border max-[1180px]:pt-5 max-[560px]:grid-cols-2 min-[1181px]:border-l min-[1181px]:border-border min-[1181px]:pl-8 max-[560px]:[&>div:last-child]:col-span-full">
              <div className="min-w-0">
                <span className={microClass}>Total budget</span>
                <strong className="mt-[7px] block truncate text-base font-medium tracking-[-0.015em] text-foreground tabular-nums">
                  {fmt.money(stats.limit)}
                </strong>
              </div>
              <div className="min-w-0">
                <span className={microClass}>Category budgets</span>
                <strong className="mt-[7px] block truncate text-base font-medium tracking-[-0.015em] text-foreground tabular-nums">
                  {rows.length}
                </strong>
              </div>
              <div className="min-w-0">
                <span className={microClass}>
                  {isCurrent ? 'Daily allowance' : 'Days in month'}
                </span>
                <strong className="mt-[7px] block truncate text-base font-medium tracking-[-0.015em] text-foreground tabular-nums">
                  {dailyAllowance !== null ? `${fmt.money(dailyAllowance)} / day` : `${days}`}
                </strong>
              </div>
            </div>
          </Card>

          <div className="mt-5 grid grid-cols-1 gap-5 min-[761px]:grid-cols-2 min-[1181px]:grid-cols-3">
            {rows.map((row) => {
              const ratioPct = row.limit > 0 ? (row.spent / row.limit) * 100 : 0
              const tone = ratioPct >= 100 ? 'danger' : ratioPct >= 85 ? 'warning' : 'neutral'
              return (
                <Card
                  className="min-w-0 rounded-[20px] p-[22px] px-6 pb-6 min-[761px]:px-8 min-[761px]:pt-7 min-[761px]:pb-[30px]"
                  key={row.budgetId}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryMark category={row.category} size={36} />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-medium tracking-[-0.008em] text-foreground">
                          {row.category.name}
                        </h3>
                        <span className="mt-0.5 block text-[12px] text-muted-foreground">
                          {Math.round(ratioPct)}% used
                        </span>
                      </div>
                    </div>
                    <ActionMenu
                      label={`Budget options for ${row.category.name}`}
                      items={[
                        {
                          label: 'Edit budget',
                          icon: Pencil,
                          onSelect: () => {
                            const budget = budgets.find((item) => item.id === row.budgetId) ?? null
                            setEditor({ open: true, budget })
                          },
                        },
                        {
                          label: 'Delete budget',
                          icon: Trash2,
                          danger: true,
                          onSelect: () => {
                            const budget = budgets.find((item) => item.id === row.budgetId) ?? null
                            setDeleteTarget(budget)
                          },
                        },
                      ]}
                    />
                  </div>
                  <div className="mt-[18px] mb-[11px] flex flex-wrap items-baseline gap-1.5">
                    <strong className="font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.018em] text-foreground tabular-nums">
                      {fmt.money(row.spent)}
                    </strong>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      of {fmt.money(row.limit)}
                    </span>
                  </div>
                  <Progress
                    value={row.ratio}
                    tone={tone}
                    height="sm"
                    label={`${row.category.name} budget used`}
                  />
                  <div className="mt-3 flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
                    <span className="tabular-nums">
                      {row.remaining >= 0
                        ? `${fmt.money(row.remaining)} left`
                        : `${fmt.money(Math.abs(row.remaining))} over`}
                    </span>
                    {tone !== 'neutral' ? (
                      <span
                        className={cn(
                          'text-xs font-medium',
                          tone === 'danger' ? 'text-expense' : 'text-warning',
                        )}
                      >
                        {tone === 'danger' ? 'Over limit' : 'Near limit'}
                      </span>
                    ) : null}
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      ) : (
        <Card className="rounded-[20px]">
          <EmptyState
            icon={Wallet}
            title={`No budgets for ${formatMonth(month)}`}
            description="Create category limits to track spending against a monthly plan."
            action={
              <Button
                className="h-10 px-4 text-[12px] font-medium"
                onClick={() => setEditor({ open: true, budget: null })}
              >
                <Plus />
                Create a budget
              </Button>
            }
          />
        </Card>
      )}

      <BudgetModal
        open={editor.open}
        onClose={() => setEditor({ open: false, budget: null })}
        month={month}
        budget={editor.budget}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteBudget(deleteTarget.id)
          notify('Budget deleted')
        }}
        title="Delete this budget?"
        description={
          deleteTarget
            ? `${categoryById.get(deleteTarget.categoryId)?.name ?? 'This'} budget for ${formatMonth(
                deleteTarget.month,
              )} will be removed. Transactions are not affected.`
            : ''
        }
        confirmLabel="Delete budget"
      />
    </>
  )
}
