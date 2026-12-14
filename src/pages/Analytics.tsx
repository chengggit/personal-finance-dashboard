import { useMemo, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Download, PieChart } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { Button, Card, EmptyState, Segmented } from '@/components/ui'
import { cn } from '@/lib/utils'
import { SummaryStrip, type StatItem } from '../components/StatStrip'
import { GroupedBarChart } from '../components/charts/BarChart'
import { LineChart } from '../components/charts/LineChart'
import { SpendingHeatmap } from '../components/charts/Heatmap'
import { useApp } from '../store'
import { useUI } from '../ui'
import { useFormat } from '../lib/useFormat'
import {
  cumulativeSpending,
  dailySpending,
  monthlySeries,
  spendingByCategory,
  totalsForMonth,
  transactionAmount,
} from '../lib/calc'
import { CURRENT_MONTH, TODAY, formatMonth, monthOf, monthRange, shiftMonth } from '../lib/format'

const PREV_MONTH = shiftMonth(CURRENT_MONTH, -1)
const DAYS_ELAPSED = Number(TODAY.slice(8, 10))
const MONTH_OPTIONS = monthRange()

const cardClass = 'flex min-w-0 flex-col rounded-[20px]'
const cardBodyClass = 'px-6 pt-5 pb-6 min-[761px]:px-8 min-[761px]:pt-6 min-[761px]:pb-8'
const microClass = 'font-sans text-xs font-medium tracking-[0.01em] text-muted-foreground'

function CardHeadRow({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-[18px] px-6 pt-6 min-[761px]:px-8 min-[761px]:pt-8">
      <div className="min-w-0">
        <h2 className="text-[16px] leading-[1.35] font-semibold tracking-[-0.02em] text-card-foreground">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-sm leading-[1.55] text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="flex flex-none items-center gap-2.5 pt-px">{action}</div> : null}
    </div>
  )
}

function CardFoot({ children }: { children: ReactNode }) {
  return (
    <div className="mt-auto px-6 pb-6 min-[761px]:px-8 min-[761px]:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-x-[18px] gap-y-1 border-t border-border pt-[18px] text-xs leading-[1.45] text-muted-foreground">
        {children}
      </div>
    </div>
  )
}

export default function Analytics() {
  const {
    state: { transactions, categories, settings },
    notify,
  } = useApp()
  const { openTransaction } = useUI()
  const fmt = useFormat()
  const [range, setRange] = useState<'6M' | '12M'>('12M')
  const [heatMonth, setHeatMonth] = useState(CURRENT_MONTH)

  const current = totalsForMonth(transactions, CURRENT_MONTH)
  const previous = totalsForMonth(transactions, PREV_MONTH)
  const currentRate = current.income > 0 ? (current.net / current.income) * 100 : 0
  const previousRate = previous.income > 0 ? (previous.net / previous.income) * 100 : 0
  const avgDaily = current.expenses / DAYS_ELAPSED
  const prevAvgDaily = previous.expenses / 30
  const deltaPct = (now: number, before: number) =>
    before !== 0 ? Math.abs(((now - before) / before) * 100) : 0

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const largest = useMemo(() => {
    const expenses = transactions.filter(
      (transaction) =>
        transaction.type === 'expense' && monthOf(transaction.date) === CURRENT_MONTH,
    )
    return expenses.reduce<(typeof expenses)[number] | null>(
      (max, transaction) =>
        !max || transactionAmount(transaction) > transactionAmount(max) ? transaction : max,
      null,
    )
  }, [transactions])
  const largestCategory = largest ? categoryById.get(largest.categoryId) : null

  const stats: StatItem[] = [
    {
      label: 'Average daily spend',
      value: fmt.money(avgDaily),
      meta: `Across ${DAYS_ELAPSED} days in December`,
      delta: {
        direction: avgDaily <= prevAvgDaily ? 'down' : 'up',
        label: `${deltaPct(avgDaily, prevAvgDaily).toFixed(1)}% vs Nov`,
        positive: avgDaily <= prevAvgDaily,
      },
    },
    {
      label: 'Largest transaction',
      value: largest ? fmt.money(transactionAmount(largest)) : '—',
      meta: largest
        ? `${largestCategory?.name ?? 'Uncategorised'} · ${fmt.shortDate(largest.date)}`
        : 'No expenses yet',
    },
    {
      label: 'Savings rate',
      value: `${currentRate.toFixed(1)}%`,
      meta: 'Of income kept this month',
      delta: {
        direction: currentRate >= previousRate ? 'up' : 'down',
        label: `${Math.abs(currentRate - previousRate).toFixed(1)} pts vs Nov`,
        positive: currentRate >= previousRate,
      },
    },
    {
      label: 'Net cash flow',
      value: fmt.signed(current.net),
      meta: `${fmt.money(current.income)} in · ${fmt.money(current.expenses)} out`,
      delta: {
        direction: current.net >= previous.net ? 'up' : 'down',
        label: `${deltaPct(current.net, previous.net).toFixed(1)}% vs Nov`,
        positive: current.net >= previous.net,
      },
    },
  ]

  const chartMonths = useMemo(() => {
    const count = range === '6M' ? 6 : 12
    return monthlySeries(transactions, count)
  }, [range, transactions])

  const categoryRows = useMemo(() => {
    const rows = spendingByCategory(transactions, CURRENT_MONTH)
      .slice(0, 6)
      .flatMap((row) => {
        const category = categoryById.get(row.categoryId)
        return category ? [{ ...row, category }] : []
      })
    const other = spendingByCategory(transactions, CURRENT_MONTH)
      .slice(6)
      .reduce((sum, row) => sum + row.amount, 0)
    if (other > 0) {
      rows.push({
        categoryId: 'other',
        amount: other,
        category: {
          id: 'other',
          name: 'Other categories',
          icon: 'Shapes',
          type: 'expense',
          color: '#8F97A3',
        },
      })
    }
    return rows
  }, [transactions, categoryById])

  const dailyLabels = Array.from({ length: DAYS_ELAPSED }, (_, index) => String(index + 1))
  const decemberPace = cumulativeSpending(transactions, CURRENT_MONTH, DAYS_ELAPSED)
  const novemberPace = cumulativeSpending(transactions, PREV_MONTH, DAYS_ELAPSED)
  const paceNow = decemberPace[decemberPace.length - 1] ?? 0
  const paceBefore = novemberPace[novemberPace.length - 1] ?? 0
  const paceDelta = paceBefore > 0 ? ((paceNow - paceBefore) / paceBefore) * 100 : 0

  const heatDaily = useMemo(() => dailySpending(transactions, heatMonth), [transactions, heatMonth])
  const heatIndex = MONTH_OPTIONS.indexOf(heatMonth)

  const monthlyRows = useMemo(
    () =>
      monthlySeries(transactions, 6).map((month) => ({
        ...month,
        net: month.income - month.expenses,
        rate: month.income > 0 ? ((month.income - month.expenses) / month.income) * 100 : 0,
      })),
    [transactions],
  )
  const averageRate = monthlyRows.reduce((sum, month) => sum + month.rate, 0) / monthlyRows.length

  const exportCsv = () => {
    const rows = [
      ['Month', 'Income', 'Expenses', 'Net', 'Savings rate'],
      ...monthlySeries(transactions, 12).map((month) => [
        month.key,
        month.income.toFixed(2),
        month.expenses.toFixed(2),
        (month.income - month.expenses).toFixed(2),
        `${(month.income > 0 ? ((month.income - month.expenses) / month.income) * 100 : 0).toFixed(1)}%`,
      ]),
    ]
    const csv = rows.map((row) => row.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'analytics-2026.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    notify('Analytics report exported')
  }

  return (
    <div className="analytics-page mx-auto w-full max-w-[1500px] [animation:page-in_0.24s_ease_both] px-[18px] pt-[18px] pb-14 min-[761px]:px-[30px] min-[761px]:pt-5 min-[761px]:pb-[72px] min-[901px]:pt-[28px] min-[1281px]:px-9 min-[1281px]:pt-[30px] min-[1281px]:pb-20">
      <PageHeader
        title="Analytics"
        subtitle="Patterns in your spending and saving over time."
        actions={
          <Button
            variant="outline"
            className="h-10 px-4 text-[12px] font-medium max-[760px]:flex-1"
            onClick={exportCsv}
          >
            <Download />
            Export CSV
          </Button>
        }
      />

      <div className="flex flex-col gap-[18px] min-[761px]:gap-6">
        <SummaryStrip stats={stats} />

        <div className="grid grid-cols-1 items-stretch gap-5 min-[1181px]:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <Card className={cardClass}>
            <CardHeadRow
              title="Income vs expenses"
              subtitle={`Monthly totals · last ${range === '12M' ? '12 months' : '6 months'}`}
              action={
                <Segmented
                  options={[
                    { value: '6M' as const, label: '6M' },
                    { value: '12M' as const, label: '12M' },
                  ]}
                  value={range}
                  onChange={setRange}
                  ariaLabel="Chart range"
                  size="compact"
                />
              }
            />
            <div className="px-6 pt-4 pb-2.5 min-[761px]:px-8">
              <div className="mt-0.5 mb-2.5 flex items-center gap-[18px] text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-[7px]">
                  <i
                    className="block h-2 w-2 rounded-full"
                    style={{ background: 'var(--chart-income)' }}
                  />
                  Income
                </span>
                <span className="inline-flex items-center gap-[7px]">
                  <i
                    className="block h-2 w-2 rounded-full"
                    style={{ background: 'var(--chart-expense)' }}
                  />
                  Expenses
                </span>
              </div>
              <GroupedBarChart
                labels={chartMonths.map((month) => month.short)}
                series={[
                  {
                    name: 'Income',
                    color: 'var(--chart-income)',
                    values: chartMonths.map((month) => month.income),
                  },
                  {
                    name: 'Expenses',
                    color: 'var(--chart-expense)',
                    values: chartMonths.map((month) => month.expenses),
                  },
                ]}
                valueFormat={fmt.axisValue}
                tooltipFormat={fmt.money}
                ariaLabel="Monthly income compared with expenses"
              />
            </div>
            <CardFoot>
              <span>
                Best month{' '}
                <strong className="font-medium text-ink-2">
                  {
                    chartMonths.reduce((best, month) =>
                      month.income - month.expenses > best.income - best.expenses ? month : best,
                    ).short
                  }
                </strong>
              </span>
              <span>
                Average saved{' '}
                <strong className="font-medium text-ink-2 tabular-nums">
                  {fmt.money(
                    chartMonths.reduce((sum, month) => sum + month.income - month.expenses, 0) /
                      chartMonths.length,
                  )}
                </strong>
              </span>
            </CardFoot>
          </Card>

          <Card className={cardClass}>
            <CardHeadRow
              title="Category breakdown"
              subtitle={`${formatMonth(CURRENT_MONTH)} spending`}
              action={<span className={microClass}>{fmt.money(current.expenses)}</span>}
            />
            <div
              className={cn(
                'px-6 pt-[17px] pb-6 min-[761px]:px-8 min-[761px]:pb-8',
                categoryRows.length === 0 && 'flex flex-1 items-center justify-center',
              )}
            >
              {categoryRows.length === 0 ? (
                <EmptyState
                  compact
                  icon={PieChart}
                  title="No spending this month"
                  description="Category totals appear as soon as the month has expenses."
                  action={
                    <Button
                      className="h-10 px-4 text-[12px] font-medium"
                      onClick={() => openTransaction()}
                    >
                      Add transaction
                    </Button>
                  }
                />
              ) : (
                <div className="flex flex-col gap-4">
                  {categoryRows.map((row) => {
                    const share = current.expenses > 0 ? (row.amount / current.expenses) * 100 : 0
                    return (
                      <div key={row.categoryId}>
                        <div className="mb-[7px] grid grid-cols-[minmax(0,1fr)_auto_40px] items-center gap-[9px] text-[12px]">
                          <span className="flex items-center gap-[7px] overflow-hidden text-ellipsis whitespace-nowrap text-ink-2">
                            <i
                              className="h-[7px] w-[7px] flex-none rounded-full"
                              style={{ background: row.category.color }}
                            />
                            {row.category.name}
                          </span>
                          <span className="text-xs font-medium text-ink-2 tabular-nums">
                            {fmt.money(row.amount)}
                          </span>
                          <span className="text-right text-xs text-muted-foreground tabular-nums">
                            {Math.round(share)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                          <span
                            className="block h-full rounded-[inherit]"
                            style={{
                              width: `${Math.max(share, 2)}%`,
                              background: row.category.color,
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            {categoryRows.length > 0 ? (
              <CardFoot>
                <span>Largest category</span>
                <strong className="font-medium text-ink-2">
                  {categoryRows[0]?.category.name ?? '—'}
                </strong>
              </CardFoot>
            ) : null}
          </Card>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-5 min-[1181px]:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <Card className={cardClass}>
            <CardHeadRow
              title="Spending pace"
              subtitle="Cumulative spend · December vs November"
              action={<span className={microClass}>Day {DAYS_ELAPSED}</span>}
            />
            <div className="px-6 pt-4 pb-2.5 min-[761px]:px-8">
              <div className="mt-0.5 mb-2.5 flex items-center gap-[18px] text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-[7px]">
                  <i
                    className="block h-2 w-2 rounded-full"
                    style={{ background: 'var(--chart-income)' }}
                  />
                  December
                </span>
                <span className="inline-flex items-center gap-[7px]">
                  <i
                    className="block h-2 w-2 rounded-full opacity-70"
                    style={{ background: 'var(--muted)' }}
                  />
                  November
                </span>
              </div>
              <LineChart
                labels={dailyLabels}
                series={[
                  {
                    name: 'December',
                    color: 'var(--chart-income)',
                    values: decemberPace,
                  },
                  {
                    name: 'November',
                    color: 'var(--muted)',
                    values: novemberPace,
                    dashed: true,
                  },
                ]}
                valueFormat={fmt.axisValue}
                tooltipFormat={fmt.money}
                ariaLabel="Cumulative daily spending, December compared with November"
              />
            </div>
            <CardFoot>
              <span>
                December to date{' '}
                <strong className="font-medium text-ink-2 tabular-nums">
                  {fmt.money(paceNow)}
                </strong>
              </span>
              <span>
                {paceDelta <= 0 ? 'Tracking' : 'Running'}{' '}
                <strong className="font-medium text-ink-2 tabular-nums">
                  {Math.abs(paceDelta).toFixed(1)}%
                </strong>{' '}
                {paceDelta <= 0 ? 'below' : 'above'} November
              </span>
            </CardFoot>
          </Card>

          <Card className={cardClass}>
            <CardHeadRow
              title="Spending calendar"
              subtitle={formatMonth(heatMonth)}
              action={
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-[30px] w-[30px] rounded-[9px] max-[760px]:h-[34px] max-[760px]:w-[34px]"
                    aria-label="Previous month"
                    disabled={heatIndex <= 0}
                    onClick={() => setHeatMonth(MONTH_OPTIONS[Math.max(0, heatIndex - 1)])}
                  >
                    <ChevronLeft size={14} strokeWidth={1.8} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-[30px] w-[30px] rounded-[9px] max-[760px]:h-[34px] max-[760px]:w-[34px]"
                    aria-label="Next month"
                    disabled={heatIndex >= MONTH_OPTIONS.length - 1}
                    onClick={() =>
                      setHeatMonth(MONTH_OPTIONS[Math.min(MONTH_OPTIONS.length - 1, heatIndex + 1)])
                    }
                  >
                    <ChevronRight size={14} strokeWidth={1.8} />
                  </Button>
                </div>
              }
            />
            <div className={cn(cardBodyClass, 'flex flex-1 flex-col')}>
              <SpendingHeatmap
                month={heatMonth}
                daily={heatDaily}
                weekStartsOn={settings.weekStartsOn}
                formatValue={fmt.money}
              />
            </div>
          </Card>
        </div>

        <Card className={cn(cardClass, 'overflow-hidden')}>
          <CardHeadRow
            title="Monthly summary"
            subtitle="Income, expenses, and savings rate by month"
            action={
              <span className={microClass}>Avg. savings rate {Math.round(averageRate)}%</span>
            }
          />
          <div className="w-full overflow-x-auto px-6 pt-3 pb-6 min-[761px]:px-8 min-[761px]:pb-7">
            <table className="w-full min-w-[650px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-2.5 pt-0 pb-3 text-left text-[12px] font-medium whitespace-nowrap text-muted-foreground first:pl-1.5">
                    Month
                  </th>
                  <th className="px-2.5 pb-3 text-right text-[12px] font-medium whitespace-nowrap text-muted-foreground">
                    Income
                  </th>
                  <th className="px-2.5 pb-3 text-right text-[12px] font-medium whitespace-nowrap text-muted-foreground">
                    Expenses
                  </th>
                  <th className="px-2.5 pb-3 text-right text-[12px] font-medium whitespace-nowrap text-muted-foreground">
                    Net
                  </th>
                  <th className="px-2.5 pb-3 text-left text-[12px] font-medium whitespace-nowrap text-muted-foreground last:pr-1.5">
                    Savings rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {monthlyRows.map((month) => (
                  <tr key={month.key} className="group">
                    <td className="rounded-l-[10px] py-[14px] pr-2.5 pl-1.5 align-middle group-hover:bg-[var(--surface-2)]">
                      <span className="text-[12px] font-medium text-ink-2">
                        {formatMonth(month.key)}
                      </span>
                    </td>
                    <td className="px-2.5 py-[14px] text-right align-middle tabular-nums group-hover:bg-[var(--surface-2)]">
                      {fmt.money(month.income)}
                    </td>
                    <td className="px-2.5 py-[14px] text-right align-middle tabular-nums group-hover:bg-[var(--surface-2)]">
                      {fmt.money(month.expenses)}
                    </td>
                    <td className="px-2.5 py-[14px] text-right align-middle tabular-nums group-hover:bg-[var(--surface-2)]">
                      <span
                        className={cn(
                          month.net > 0 && 'text-income',
                          month.net < 0 && 'text-expense',
                        )}
                      >
                        {fmt.signed(month.net)}
                      </span>
                    </td>
                    <td className="rounded-r-[10px] py-[14px] pr-1.5 pl-2.5 align-middle group-hover:bg-[var(--surface-2)]">
                      <div className="flex min-w-[130px] items-center gap-[9px]">
                        <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--surface-3)]">
                          <i
                            className={cn(
                              'block h-full rounded-[inherit]',
                              month.rate > 0 ? 'bg-income' : 'bg-foreground',
                            )}
                            style={{ width: `${Math.max(month.rate, 2)}%` }}
                          />
                        </span>
                        <span className="tabular-nums">{Math.round(month.rate)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
