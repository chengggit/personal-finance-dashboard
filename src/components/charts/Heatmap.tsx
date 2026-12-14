import { useState } from 'react'
import { parseDate } from '../../lib/format'
import { cn } from '@/lib/utils'

export function SpendingHeatmap({
  month,
  daily,
  weekStartsOn,
  formatValue,
}: {
  month: string
  daily: Map<number, { amount: number; count: number }>
  weekStartsOn: 'monday' | 'sunday'
  formatValue: (value: number) => string
}) {
  const [hovered, setHovered] = useState<number | null>(null)
  const [year, monthNumber] = month.split('-').map(Number)
  const days = new Date(year, monthNumber, 0).getDate()
  const first = parseDate(`${month}-01`)
  const offset = weekStartsOn === 'monday' ? (first.getDay() + 6) % 7 : first.getDay()
  const max = Math.max(0, ...[...daily.values()].map((item) => item.amount))
  const weekdayLabels =
    weekStartsOn === 'monday'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const levelFor = (amount: number) => {
    if (amount <= 0) return 0
    const ratio = amount / (max || 1)
    if (ratio < 0.16) return 1
    if (ratio < 0.36) return 2
    if (ratio < 0.62) return 3
    return 4
  }

  const hoveredData = hovered ? daily.get(hovered) : null
  const hoveredLabel = hovered
    ? new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
      }).format(new Date(year, monthNumber - 1, hovered))
    : null

  const total = [...daily.values()].reduce((sum, item) => sum + item.amount, 0)
  const activeDays = [...daily.values()].filter((item) => item.amount > 0).length

  // Rows flex to fill the card rather than reserving blank space: the grid
  // stretches to the shared card height, so five- and six-week months occupy
  // the same height and the surrounding cards never shift.
  const weeks = Math.ceil((offset + days) / 7)

  const cellClass =
    'flex min-h-0 w-full items-start justify-start rounded-[7px] p-[5px] font-sans text-[10px] font-medium transition-shadow hover:shadow-[inset_0_0_0_2px_var(--ink)] focus-visible:shadow-[inset_0_0_0_2px_var(--ink)] focus-visible:outline-none'

  return (
    <div className="flex h-full flex-col">
      <div
        className="mb-[15px] flex min-h-[26px] flex-none items-baseline gap-2.5 text-xs text-muted-foreground"
        aria-live="polite"
      >
        {hoveredData ? (
          <>
            <span>{hoveredLabel}</span>
            <strong className="text-sm font-medium text-foreground tabular-nums">
              {formatValue(hoveredData.amount)}
            </strong>
            <span className="ml-auto text-[12px] text-muted-foreground">
              {hoveredData.count} {hoveredData.count === 1 ? 'transaction' : 'transactions'}
            </span>
          </>
        ) : (
          <>
            <span>{activeDays} spending days</span>
            <strong className="text-sm font-medium text-foreground tabular-nums">
              {formatValue(total)}
            </strong>
            <span className="ml-auto text-[12px] text-muted-foreground">
              Hover a day for detail
            </span>
          </>
        )}
      </div>

      <div
        className="grid flex-1 grid-cols-7 gap-[5px]"
        style={{ gridTemplateRows: `auto repeat(${weeks}, minmax(0, 1fr))` }}
        role="grid"
        aria-label={`Daily spending for ${month}: ${activeDays} spending days, ${formatValue(total)} total.`}
      >
        {weekdayLabels.map((label) => (
          <div
            className="pb-1 text-center font-sans text-[10px] text-muted-foreground"
            role="columnheader"
            key={label}
          >
            {label.slice(0, 2)}
          </div>
        ))}
        {Array.from({ length: offset }, (_, index) => (
          <div
            className="min-h-0 w-full"
            role="gridcell"
            aria-hidden="true"
            key={`empty-${index}`}
          />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1
          const data = daily.get(day)
          const level = levelFor(data?.amount ?? 0)
          const label = new Intl.DateTimeFormat('en-GB', {
            day: 'numeric',
            month: 'long',
          }).format(new Date(year, monthNumber - 1, day))
          return (
            <div
              key={day}
              className={cn(
                cellClass,
                'chart-fade-in',
                level >= 4 ? 'text-white' : level === 3 ? 'text-white/85' : 'text-faint',
              )}
              style={{
                background: `var(--heat-${level})`,
                animationDelay: `${Math.min(index * 4, 220)}ms`,
              }}
              role="gridcell"
              tabIndex={0}
              aria-label={`${label}: ${
                data ? formatValue(data.amount) : 'no spending'
              }${data && data.count ? `, ${data.count} transactions` : ''}`}
              onPointerEnter={() => setHovered(day)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(day)}
              onBlur={() => setHovered(null)}
              onClick={() => setHovered(day)}
            >
              <span>{day}</span>
            </div>
          )
        })}
      </div>

      <div className="mt-3.5 flex flex-none items-center gap-[5px] text-[12px] text-muted-foreground">
        <span className="mr-0.5">Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <i
            key={level}
            className="block h-3 w-3 rounded-[3px]"
            style={{ background: `var(--heat-${level})` }}
          />
        ))}
        <span className="ml-0.5">More</span>
      </div>
    </div>
  )
}
