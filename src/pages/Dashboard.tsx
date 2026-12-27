import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Plus, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { ContourLines } from '../components/ContourLines'
import { Button, Card, EmptyState, Progress, Segmented } from '@/components/ui'
import { cn } from '@/lib/utils'
import { LineChart } from '../components/charts/LineChart'
import { BalanceTrend } from '../components/charts/BalanceTrend'
import { DonutChart } from '../components/charts/DonutChart'
import { CategoryLabel, CategoryMark, ReceiptMark, TxAmount, TypeMark } from '../components/finance'
import { useApp } from '../store'
import { useUI } from '../ui'
import { useFormat } from '../lib/useFormat'
import {
  accountsTotal,
  budgetStats,
  monthTransactions,
  monthlySeries,
  spendingByCategory,
  totalsForMonth,
} from '../lib/calc'
import { CURRENT_MONTH, formatLongDate, formatMonth, shiftMonth } from '../lib/format'

const PREV_MONTH = shiftMonth(CURRENT_MONTH, -1)

const ranges = [
  { value: '3M' as const, label: '3M' },
  { value: '6M' as const, label: '6M' },
  { value: '1Y' as const, label: '1Y' },
]

/** Shared card chrome: 20px radius, 24px padding on mobile / 32px above 760px. */
const cardClass = 'flex min-w-0 flex-col rounded-[20px]'
const cardBodyClass = 'px-6 pt-5 pb-6 min-[761px]:px-8 min-[761px]:pt-6 min-[761px]:pb-8'
const linkClass =
  'inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap text-muted-foreground no-underline transition-colors hover:text-foreground'

/** Card header row matching the legacy card__head metrics. */
function CardHeadRow({
  title,
  subtitle,
  action,
  stackOnSmall,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  stackOnSmall?: boolean
}) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-[18px] px-6 pt-6 min-[761px]:px-8 min-[761px]:pt-8',
        stackOnSmall && 'max-[560px]:flex-col max-[560px]:gap-3',
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[16px] leading-[1.35] font-semibold tracking-[-0.02em] text-card-foreground">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-sm leading-[1.55] text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {action ? (
        <div
          className={cn(
            'flex flex-none items-center gap-[10px] pt-px',
            stackOnSmall && 'max-[560px]:w-full max-[560px]:justify-start',
          )}
        >
          {action}
        </div>
      ) : null}
    </div>
  )
}

export default function Dashboard() {
  const {
    state: { transactions, budgets, accounts, categories, goals, settings },
  } = useApp()
  const { openTransaction } = useUI()
  const fmt = useFormat()
  const [range, setRange] = useState<'3M' | '6M' | '1Y'>('6M')
  const [activeCategory, setActiveCategory] = useState<number | null>(null)

  const current = totalsForMonth(transactions, CURRENT_MONTH)
  const previous = totalsForMonth(transactions, PREV_MONTH)
  const budget = budgetStats(budgets, transactions, CURRENT_MONTH)
  const accountTotal = accountsTotal(accounts)
  // Nearest deadline first, funded goals last, and only the three that fit the
  // strip; anything beyond stays a click away in the Savings section.
  const bannerGoals = [...goals]
    .sort((a, b) => {
      const doneA = a.saved >= a.target ? 1 : 0
      const doneB = b.saved >= b.target ? 1 : 0
      return doneA - doneB || a.targetDate.localeCompare(b.targetDate)
    })
    .slice(0, 3)
  // The banner summarises exactly the goals it lists, so its numbers always
  // reconcile with the bars beside them.
  const goalsSaved = bannerGoals.reduce((sum, goal) => sum + goal.saved, 0)
  const goalsTarget = bannerGoals.reduce((sum, goal) => sum + goal.target, 0)
  const goalsProgress = goalsTarget > 0 ? goalsSaved / goalsTarget : 0
  const activeGoals = bannerGoals.filter((goal) => goal.saved < goal.target).length
  const hiddenGoals = goals.length - bannerGoals.length
  const balanceWindow = useMemo(() => monthlySeries(transactions, 6), [transactions])
  const balanceTrend = useMemo(() => {
    let running = accountTotal
    const values = new Array<number>(balanceWindow.length)
    for (let index = balanceWindow.length - 1; index >= 0; index -= 1) {
      values[index] = running
      running -= balanceWindow[index].income - balanceWindow[index].expenses
    }
    return values
  }, [balanceWindow, accountTotal])
  const previousBalance = balanceTrend.length > 1 ? balanceTrend[balanceTrend.length - 2] : 0
  const balanceDelta =
    previousBalance > 0 ? ((accountTotal - previousBalance) / previousBalance) * 100 : 0
  const currentTx = monthTransactions(transactions, CURRENT_MONTH)
  const expenseCount = currentTx.filter((tx) => tx.type === 'expense').length
  const incomeCount = currentTx.filter((tx) => tx.type === 'income').length
  const usedPercent = budget.limit > 0 ? (budget.spent / budget.limit) * 100 : 0
  const previousRemaining = budget.limit - previous.expenses
  const remainingDelta = budget.remaining - previousRemaining
  const net = current.income - current.expenses
  const currentRate = current.income > 0 ? (net / current.income) * 100 : 0
  const previousRate =
    previous.income > 0 ? ((previous.income - previous.expenses) / previous.income) * 100 : 0

  const pct = (value: number, base: number) =>
    base > 0 ? Math.abs(((value - base) / base) * 100) : 0

  const accountOrder = ['Checking', 'Savings', 'Investment', 'Crypto', 'Cash']
  const heroAccounts = [...accounts].sort(
    (a, b) => accountOrder.indexOf(a.kind) - accountOrder.indexOf(b.kind),
  )

  const metricValue = (amount: number) => fmt.money(amount)

  const heroMetrics = [
    {
      label: 'Monthly income',
      value: metricValue(current.income),
      direction: current.income >= previous.income ? ('up' as const) : ('down' as const),
      positive: current.income >= previous.income,
      delta: `${pct(current.income, previous.income).toFixed(1)}%`,
      meta: `${incomeCount} payments`,
    },
    {
      label: 'Monthly expenses',
      value: metricValue(current.expenses),
      direction: current.expenses <= previous.expenses ? ('down' as const) : ('up' as const),
      // Spending less is the good outcome, even though the arrow points down.
      positive: current.expenses <= previous.expenses,
      delta: `${pct(current.expenses, previous.expenses).toFixed(1)}%`,
      meta: `${expenseCount} txns`,
    },
    {
      label: 'Remaining budget',
      value: metricValue(budget.remaining),
      direction: remainingDelta >= 0 ? ('up' as const) : ('down' as const),
      positive: remainingDelta >= 0,
      delta: `${remainingDelta >= 0 ? '+' : '−'}${fmt.money(Math.abs(remainingDelta))}`,
      meta: `${Math.round(usedPercent)}% used`,
    },
    {
      label: 'Savings rate',
      value: `${currentRate.toFixed(1)}%`,
      direction: currentRate >= previousRate ? ('up' as const) : ('down' as const),
      positive: currentRate >= previousRate,
      delta: `${Math.abs(currentRate - previousRate).toFixed(1)}%`,
      meta: `${fmt.signed(net)} net`,
    },
  ]

  const chartMonths = useMemo(() => {
    const count = range === '3M' ? 3 : range === '6M' ? 6 : 12
    return monthlySeries(transactions, count)
  }, [range, transactions])

  const rangeNet = chartMonths.reduce((sum, month) => sum + month.income - month.expenses, 0)
  const rangeIncome = chartMonths.reduce((sum, month) => sum + month.income, 0)
  const rangeRate = rangeIncome > 0 ? (rangeNet / rangeIncome) * 100 : 0

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const accountById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  )

  const breakdown = useMemo(() => {
    const rows = spendingByCategory(transactions, CURRENT_MONTH)
    const top = rows.slice(0, 5).flatMap((row) => {
      const category = categoryById.get(row.categoryId)
      return category
        ? [
            {
              id: row.categoryId,
              name: category.name,
              value: row.amount,
              color: category.color,
            },
          ]
        : []
    })
    const rest = rows.slice(5).reduce((sum, row) => sum + row.amount, 0)
    if (rest > 0) {
      top.push({
        id: 'other',
        name: 'Other',
        value: rest,
        color: '#8F97A3',
      })
    }
    const grayRamp = ['#111214', '#3A3A3A', '#666666', '#8A8A8A', '#B3B3B3', '#D8D8D8']
    return top.map((item, index) => ({
      ...item,
      color: grayRamp[index] ?? grayRamp[grayRamp.length - 1],
    }))
  }, [transactions, categoryById])

  const budgetRows = useMemo(
    () =>
      [...budget.rows]
        .sort((a, b) => b.ratio - a.ratio)
        .slice(0, 5)
        .flatMap((row) => {
          const category = categoryById.get(row.categoryId)
          return category ? [{ ...row, category }] : []
        }),
    [budget.rows, categoryById],
  )

  const recent = useMemo(
    () => [...currentTx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4),
    [currentTx],
  )

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const displayName = settings.displayName?.trim()
  const wideToken = fmt.symbol.length > 1

  return (
    <div className="dashboard mx-auto w-full max-w-[1360px] [animation:page-in_0.24s_ease_both] px-[18px] pt-[18px] pb-14 min-[761px]:px-[30px] min-[761px]:pt-5 min-[761px]:pb-[72px] min-[901px]:pt-8 min-[1281px]:px-12 min-[1281px]:pt-9 min-[1281px]:pb-9">
      <PageHeader
        variant="dashboard"
        eyebrow={formatLongDate(new Date())}
        title={displayName ? `${greeting}, ${displayName}.` : `${greeting}.`}
        documentTitle="Dashboard"
        subtitle="A clear, unhurried view of where your capital stands today."
        searchLabel="Search merchant or category"
        actions={
          <Button
            className="h-[42px] gap-2 rounded-full border border-primary px-5 text-[12px] font-medium tracking-[-0.005em] hover:border-[var(--ink-hover)] hover:bg-[var(--ink-hover)] max-[760px]:w-full"
            onClick={() => openTransaction()}
          >
            <Plus />
            Add transaction
          </Button>
        }
      />

      <div className="grid gap-[18px] min-[761px]:gap-6 min-[1181px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-[18px] min-[761px]:gap-6">
          <section
            className={cn(
              'relative flex min-h-[260px] flex-col overflow-hidden rounded-[28px] border border-[#1c1d21] bg-[#0b0b0b] p-6 text-[#f5f6f8] shadow-[0_18px_50px_rgba(10,12,17,0.18)] min-[761px]:p-7 dark:border-[#e7e9ed] dark:bg-white dark:text-[#0b0b0b] dark:shadow-[0_18px_50px_rgba(0,0,0,0.28)]',
              '[--hero-bg:#0b0b0b] [--hero-chip-bg:rgba(255,255,255,0.065)] [--hero-chip-ink:#d9dde3] [--hero-divider:rgba(255,255,255,0.13)] [--hero-glow-2:rgba(255,255,255,0.035)] [--hero-glow:rgba(255,255,255,0.09)] [--hero-ink:#f5f6f8] [--hero-line:rgba(255,255,255,0.1)] [--hero-muted:#aeb4be] [--hero-negative:#ff7a61] [--hero-positive:#3ddc97]',
              'dark:[--hero-bg:#ffffff] dark:[--hero-chip-bg:#f4f5f7] dark:[--hero-chip-ink:#4b515a] dark:[--hero-divider:rgba(11,12,15,0.11)] dark:[--hero-glow-2:rgba(11,12,15,0.025)] dark:[--hero-glow:rgba(11,12,15,0.055)] dark:[--hero-ink:#0b0b0b] dark:[--hero-line:rgba(11,12,15,0.08)] dark:[--hero-muted:#5b616b] dark:[--hero-negative:#c93a22] dark:[--hero-positive:#047857]',
            )}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 78% 120%, var(--hero-glow) 0%, transparent 55%), radial-gradient(ellipse at 12% -20%, var(--hero-glow-2) 0%, transparent 44%)',
              }}
            />
            <ContourLines className="text-[var(--hero-line)] opacity-50" />

            <div className="relative z-10 text-xs font-medium text-[var(--hero-muted)] uppercase">
              Total balance
            </div>

            <div className="relative z-10 mt-[14px] flex flex-wrap gap-1.5 min-[761px]:gap-2">
              {heroAccounts.map((account) => (
                <span
                  className="inline-flex items-center gap-[7px] rounded-full bg-[var(--hero-chip-bg)] px-[10px] py-[5px] text-[12px] leading-none text-[var(--hero-chip-ink)] max-[760px]:text-[12px]"
                  key={account.id}
                >
                  <span className="text-[var(--hero-muted)]">{account.kind}</span>
                  <strong className="font-medium text-[var(--hero-chip-ink)] tabular-nums">
                    {fmt.money(account.balance, { compact: true })}
                  </strong>
                </span>
              ))}
            </div>

            <div className="relative z-10 mt-5 flex flex-col gap-6 pb-[2px] min-[1181px]:flex-row min-[1181px]:items-end min-[1181px]:justify-between min-[1181px]:gap-8">
              <div className="min-w-0">
                <p
                  className={cn(
                    'overflow-hidden font-serif [line-height:0.9] font-normal tracking-[-0.03em] text-ellipsis whitespace-nowrap text-[var(--hero-ink)]',
                    wideToken
                      ? 'text-[40px] min-[561px]:text-[44px] min-[761px]:text-[48px]'
                      : 'text-[48px] min-[561px]:text-[52px] min-[761px]:text-[56px]',
                  )}
                >
                  {fmt.money(accountTotal)}
                </p>
                <p className="mt-[9px] text-sm text-[var(--hero-muted)] min-[761px]:mt-2.5">
                  {balanceDelta >= 0 ? 'Up' : 'Down'} {Math.abs(balanceDelta).toFixed(1)}% from{' '}
                  {formatMonth(PREV_MONTH, true)}
                </p>
              </div>
              <BalanceTrend
                values={balanceTrend}
                label="Balance trend over the last six months"
                labels={balanceWindow.map((month) => month.short)}
                formatValue={fmt.money}
              />
            </div>

            <div className="relative z-10 mt-5 grid grid-cols-2 gap-y-[22px] border-t border-[var(--hero-divider)] pt-4 min-[761px]:grid-cols-4">
              {heroMetrics.map((metric) => {
                const DeltaIcon = metric.direction === 'up' ? ArrowUpRight : ArrowDownRight
                return (
                  <div
                    className="min-w-0 border-l border-[var(--hero-divider)] px-3 first:border-l-0 first:pl-0 last:pr-0 max-[760px]:odd:border-l-0 max-[760px]:odd:pl-0 max-[760px]:even:pr-0"
                    key={metric.label}
                  >
                    <span className="block truncate text-[12px] text-[var(--hero-muted)]">
                      {metric.label}
                    </span>
                    <p
                      className={cn(
                        'mt-2 overflow-hidden font-serif [line-height:1.05] font-normal tracking-[-0.02em] text-ellipsis whitespace-nowrap text-[var(--hero-ink)]',
                        wideToken
                          ? 'text-[22px] min-[761px]:text-[32px]'
                          : 'text-[28px] min-[561px]:text-[32px] min-[761px]:text-[32px]',
                      )}
                    >
                      {metric.value}
                    </p>
                    <div className="mt-[9px] flex items-center gap-[6px]">
                      <span
                        className={cn(
                          // No pill behind the delta: the tinted fill competed
                          // with the green/red text and muddied both. Colour
                          // sits directly on the hero surface instead.
                          'inline-flex items-center gap-[3px] text-[12px] font-medium whitespace-nowrap',
                          // Semantic tones read against the dark hero: bright
                          // green/red on the inverted (dark) theme tokens.
                          metric.positive
                            ? 'text-[var(--hero-positive)]'
                            : 'text-[var(--hero-negative)]',
                        )}
                      >
                        <DeltaIcon size={12} strokeWidth={2} aria-hidden />
                        {metric.delta}
                      </span>
                      <span className="min-w-0 truncate text-[12px] text-[var(--hero-muted)] max-[560px]:hidden">
                        {metric.meta}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <Card className={cardClass}>
            <CardHeadRow
              stackOnSmall
              title="Spending overview"
              subtitle={`Monthly income vs. expenses · Last ${
                range === '1Y' ? '12 months' : range === '6M' ? '6 months' : '3 months'
              }`}
              action={
                <div className="flex w-full flex-wrap items-center gap-x-[14px] gap-y-[10px] min-[561px]:w-auto min-[561px]:gap-x-4 min-[561px]:gap-y-3 min-[761px]:justify-end min-[761px]:gap-x-[18px] min-[761px]:gap-y-0">
                  <div className="flex items-center gap-[18px] text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-[6px]">
                      <i
                        className="block h-2 w-2 rounded-full"
                        style={{ background: 'var(--chart-income)' }}
                      />
                      Income
                    </span>
                    <span className="inline-flex items-center gap-[6px]">
                      <i
                        className="block h-2 w-2 rounded-full"
                        style={{ background: 'var(--chart-expense)' }}
                      />
                      Expenses
                    </span>
                  </div>
                  <Segmented
                    options={ranges}
                    value={range}
                    onChange={setRange}
                    ariaLabel="Time range"
                    size="compact"
                    className="border-transparent"
                  />
                </div>
              }
            />
            <div className="px-6 pt-3 pb-4 min-[761px]:px-8 min-[761px]:pb-4">
              <LineChart
                key={range}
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
                fillFirstSeries
                height={240}
                valueFormat={fmt.axisValue}
                tooltipFormat={fmt.money}
                ariaLabel={`Income and expenses over the last ${range}`}
              />
            </div>
            <div className="mt-auto px-6 pb-6 min-[761px]:px-8 min-[761px]:pb-8">
              <div className="flex flex-wrap items-center justify-between gap-x-[18px] gap-y-1 border-t border-border pt-[18px] text-sm leading-[1.45] text-muted-foreground">
                <span>
                  Net for period
                  <strong
                    className={cn(
                      'font-medium tabular-nums',
                      rangeNet >= 0 ? 'text-income' : 'text-expense',
                    )}
                  >
                    {' '}
                    {fmt.signed(rangeNet)}
                  </strong>
                </span>
                <span>
                  Savings rate{' '}
                  <strong className="font-medium text-foreground tabular-nums">
                    {Math.round(rangeRate)}%
                  </strong>
                </span>
              </div>
            </div>
          </Card>

          <Card className={cn(cardClass, 'flex-1')}>
            <CardHeadRow
              title="Recent transactions"
              subtitle={`${currentTx.length} movements this month`}
              action={
                <Link className={linkClass} to="/transactions">
                  View all <ArrowUpRight size={13} strokeWidth={1.8} />
                </Link>
              }
            />
            <div className="px-6 pt-5 pb-6 min-[761px]:px-8 min-[761px]:pt-4 min-[761px]:pb-6">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pr-3 pb-3 pl-3 text-sm font-medium text-ink-2">Description</th>
                    <th className="px-3 pb-3 text-sm font-medium text-ink-2 max-[559px]:hidden">
                      Category
                    </th>
                    <th className="px-3 pb-3 text-sm font-medium text-ink-2 max-[759px]:hidden">
                      Account
                    </th>
                    <th className="px-3 pb-3 text-sm font-medium text-ink-2 max-[559px]:hidden">
                      Date
                    </th>
                    <th className="px-3 pr-3 pb-3 text-right text-sm font-medium text-ink-2">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((transaction) => {
                    const category = categoryById.get(transaction.categoryId)
                    const account = accountById.get(transaction.accountId)
                    return (
                      <tr key={transaction.id} className="group h-[60px]">
                        <td className="rounded-l-[10px] py-2.5 pr-3 pl-3 align-middle group-hover:bg-[var(--surface-2)]">
                          <div className="flex min-w-0 items-center gap-3">
                            {transaction.type === 'transfer' ? (
                              <TypeMark type={transaction.type} />
                            ) : (
                              <CategoryMark category={category} size={28} />
                            )}
                            <div className="flex min-h-10 min-w-0 flex-col justify-center">
                              <span className="flex max-w-[210px] min-w-0 items-center gap-1.5">
                                <span className="block min-w-0 truncate text-sm font-medium tracking-[-0.005em] text-foreground">
                                  {transaction.description}
                                </span>
                                <ReceiptMark transaction={transaction} />
                              </span>
                              {transaction.note ? (
                                <span className="mt-0.5 block max-w-[210px] truncate text-[12px] text-muted-foreground">
                                  {transaction.note}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 align-middle group-hover:bg-[var(--surface-2)] max-[559px]:hidden">
                          {transaction.type === 'transfer' ? (
                            <span className="text-[14px] whitespace-nowrap text-muted-foreground">
                              Transfer
                            </span>
                          ) : (
                            <CategoryLabel
                              category={category}
                              dot={false}
                              className="text-[14px] text-muted-foreground"
                            />
                          )}
                        </td>
                        <td className="px-3 py-2.5 align-middle text-[14px] whitespace-nowrap text-muted-foreground group-hover:bg-[var(--surface-2)] max-[759px]:hidden">
                          {account?.name ?? 'Closed account'}
                        </td>
                        <td className="px-3 py-2.5 align-middle text-[14px] whitespace-nowrap text-muted-foreground tabular-nums group-hover:bg-[var(--surface-2)] max-[559px]:hidden">
                          {fmt.shortDate(transaction.date)}
                        </td>
                        <td className="rounded-r-[10px] py-2.5 pr-3 pl-3 text-right align-middle group-hover:bg-[var(--surface-2)]">
                          <TxAmount transaction={transaction} className="text-[14px] font-medium" />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <aside className="flex min-w-0 flex-col gap-[18px] min-[761px]:gap-6">
          <Card className={cardClass}>
            <CardHeadRow
              title="Expense breakdown"
              subtitle={fmt.month(CURRENT_MONTH)}
              action={
                <Link className={linkClass} to="/analytics">
                  Details <ArrowUpRight size={13} strokeWidth={1.8} />
                </Link>
              }
            />
            <div className="flex flex-col items-center px-6 pt-5 pb-6 min-[700px]:max-[1180px]:flex-row min-[700px]:max-[1180px]:gap-[30px] min-[761px]:px-8 min-[761px]:pt-6 min-[761px]:pb-8">
              <DonutChart
                data={breakdown}
                total={current.expenses}
                formatValue={fmt.money}
                compactValue={fmt.compact}
                centerLabel="Spent"
                activeIndex={activeCategory}
                onActive={setActiveCategory}
              />
              <div className="w-full pt-2 min-[700px]:max-[1180px]:min-w-0 min-[700px]:max-[1180px]:flex-1 min-[700px]:max-[1180px]:pt-0">
                {breakdown.map((row, index) => (
                  <div
                    className={cn(
                      'grid grid-cols-[9px_minmax(0,1fr)_auto_48px] items-center gap-[12px] rounded-[10px] px-2.5 py-[10px] text-sm transition-[background-color,opacity] duration-[120ms]',
                      activeCategory === index && 'bg-muted',
                      activeCategory !== null && activeCategory !== index && 'opacity-45',
                    )}
                    key={row.id}
                    onPointerEnter={() => setActiveCategory(index)}
                    onPointerLeave={() => setActiveCategory(null)}
                  >
                    <span
                      className="h-[9px] w-[9px] rounded-full"
                      style={{ background: row.color }}
                    />
                    <span className="truncate text-sm text-ink-2">{row.name}</span>
                    <span className="text-sm font-medium text-ink-2 tabular-nums">
                      {fmt.money(row.value)}
                    </span>
                    <span className="text-right text-[12px] text-muted-foreground tabular-nums">
                      {Math.round((row.value / (current.expenses || 1)) * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className={cn(cardClass, 'flex-1')}>
            <CardHeadRow
              title="Budget overview"
              subtitle="Monthly category caps"
              action={
                <Link
                  className="text-sm font-medium text-muted-foreground no-underline transition-colors hover:text-foreground"
                  to="/budgets"
                >
                  December
                </Link>
              }
            />
            <div
              className={cn(
                cardBodyClass,
                budgetRows.length ? 'space-y-[18px]' : 'flex flex-1 items-center justify-center',
              )}
            >
              {budgetRows.length === 0 ? (
                <EmptyState
                  compact
                  icon={Target}
                  title="No budgets yet"
                  description="Set monthly caps to keep an eye on categories."
                  action={
                    <Button asChild variant="outline" className="h-9 px-4 text-[12px] font-medium">
                      <Link to="/plan?tab=budgets">Set a budget</Link>
                    </Button>
                  }
                />
              ) : null}
              {budgetRows.map((row) => {
                const ratioPct = row.limit > 0 ? (row.spent / row.limit) * 100 : 0
                const tone = ratioPct >= 100 ? 'danger' : ratioPct >= 85 ? 'warning' : 'neutral'
                return (
                  <div key={row.budgetId}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-foreground">
                        {row.category.name}
                      </span>
                      <span
                        className={cn(
                          'tabular-nums',
                          tone === 'danger' &&
                            'rounded-full bg-foreground px-2.5 py-[3px] text-xs font-medium text-background',
                          tone === 'warning' &&
                            'rounded-full bg-muted px-2.5 py-[3px] text-xs font-medium text-foreground',
                          tone === 'neutral' && 'text-[12px] font-medium text-muted-foreground',
                        )}
                      >
                        {Math.round(ratioPct)}%
                      </span>
                    </div>
                    <Progress
                      value={row.ratio}
                      tone={tone === 'neutral' ? 'neutral' : 'ink'}
                      height="sm"
                      label={`${row.category.name} budget used`}
                    />
                    <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        {fmt.money(row.spent)} of {fmt.money(row.limit)}
                      </span>
                      <span className="tabular-nums">
                        {row.remaining >= 0
                          ? `${fmt.money(row.remaining)} left`
                          : `${fmt.money(Math.abs(row.remaining))} over cap`}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </aside>
      </div>

      <section
        aria-label="Savings goals overview"
        className="relative mt-[18px] overflow-hidden rounded-[20px] bg-foreground px-6 py-6 text-background min-[761px]:mt-6 min-[761px]:px-8 min-[761px]:py-7"
      >
        <ContourLines className="text-background/10" />

        <div className="relative flex items-center justify-between gap-4">
          <span className="font-sans text-xs font-medium tracking-[0.08em] text-background/60 uppercase">
            Savings goals
          </span>
          <Link
            to="/plan?tab=savings"
            className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap text-background/75 no-underline transition-colors hover:text-background"
          >
            View savings <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden />
          </Link>
        </div>

        {goals.length === 0 ? (
          <div className="relative mt-4 flex flex-col gap-4 min-[761px]:flex-row min-[761px]:items-center min-[761px]:justify-between min-[761px]:gap-8">
            <div className="min-w-0">
              <p className="font-serif text-[24px] leading-[1.15] font-normal tracking-[-0.02em]">
                No goals yet
              </p>
              <p className="mt-2 max-w-[420px] text-sm leading-relaxed text-background/65">
                Set a target and a date to start tracking what you're saving toward.
              </p>
            </div>
            <Button
              asChild
              className="h-10 bg-background px-4 text-[12px] font-medium text-foreground hover:bg-background/90 max-[760px]:w-full"
            >
              <Link to="/plan?tab=savings">Create a goal</Link>
            </Button>
          </div>
        ) : (
          <div className="relative mt-4 flex flex-col gap-6 min-[1181px]:flex-row min-[1181px]:items-end min-[1181px]:justify-between min-[1181px]:gap-12">
            <div className="min-w-0 min-[1181px]:w-[300px] min-[1181px]:flex-none">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <strong className="font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.018em] tabular-nums">
                  {fmt.money(goalsSaved)}
                </strong>
                <span className="text-sm text-background/65 tabular-nums">
                  of {fmt.money(goalsTarget)}
                </span>
              </p>
              <Progress
                value={goalsProgress}
                tone="inverse"
                height="sm"
                label="Overall savings progress"
                className="mt-3"
              />
              <span className="mt-2 block text-xs text-background/60 tabular-nums">
                {Math.round(goalsProgress * 100)}% funded ·{' '}
                {hiddenGoals > 0
                  ? `+${hiddenGoals} more ${hiddenGoals === 1 ? 'goal' : 'goals'}`
                  : `${activeGoals} ${activeGoals === 1 ? 'goal' : 'goals'} in progress`}
              </span>
            </div>

            <div className="grid min-w-0 flex-1 grid-cols-1 gap-x-8 gap-y-4 min-[561px]:grid-cols-3">
              {bannerGoals.map((goal) => {
                const goalProgress = goal.target > 0 ? goal.saved / goal.target : 0
                return (
                  <div className="min-w-0" key={goal.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium text-background">
                        {goal.name}
                      </span>
                      <span className="flex-none text-xs text-background/60 tabular-nums">
                        {Math.round(goalProgress * 100)}%
                      </span>
                    </div>
                    <Progress
                      value={goalProgress}
                      tone="inverse"
                      height="sm"
                      label={`${goal.name} progress`}
                      className="mt-2"
                    />
                    <span className="mt-1.5 block truncate text-xs text-background/60 tabular-nums">
                      {fmt.money(goal.saved)} of {fmt.money(goal.target)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
