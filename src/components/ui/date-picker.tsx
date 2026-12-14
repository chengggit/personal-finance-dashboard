import { useEffect, useMemo, useRef, useState } from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useApp } from '../../store'
import { useFormat } from '../../lib/useFormat'
import { parseDate } from '../../lib/format'

const pad = (value: number) => String(value).padStart(2, '0')
const toISO = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`

const monthNameFormat = new Intl.DateTimeFormat('en-GB', { month: 'long' })

/**
 * Themed date field: the native `<input type="date">` picker is drawn by the
 * OS and cannot be styled, so this renders a button that opens a calendar
 * popover built from the app's own tokens.
 */
export function DatePicker({
  value,
  onChange,
  id,
  className,
  'aria-label': ariaLabel,
}: {
  /** ISO date, YYYY-MM-DD. */
  value: string
  onChange: (value: string) => void
  id?: string
  className?: string
  'aria-label'?: string
}) {
  const fmt = useFormat()
  const {
    state: { settings },
  } = useApp()
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<'days' | 'months' | 'years'>('days')
  const listRef = useRef<HTMLDivElement>(null)

  const selected = value ? parseDate(value) : null
  const [month, setMonth] = useState(() => {
    const base = selected ?? new Date()
    return { year: base.getFullYear(), month: base.getMonth() }
  })

  const daysInMonth = new Date(month.year, month.month + 1, 0).getDate()
  const first = new Date(month.year, month.month, 1)
  const offset = settings.weekStartsOn === 'monday' ? (first.getDay() + 6) % 7 : first.getDay()
  const weekdays =
    settings.weekStartsOn === 'monday'
      ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
      : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  const monthName = monthNameFormat.format(first)

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => ({
        month: index,
        label: monthNameFormat.format(new Date(2020, index, 1)),
      })),
    [],
  )

  // Fifty years either side of the month on screen: the list scrolls, so a
  // wide range costs nothing and covers old entries and long-range goals.
  const yearOptions = useMemo(
    () => Array.from({ length: 101 }, (_, index) => month.year - 50 + index),
    [month.year],
  )

  const shift = (delta: number) => {
    const next = new Date(month.year, month.month + delta, 1)
    setMonth({ year: next.getFullYear(), month: next.getMonth() })
  }

  const today = new Date()
  const todayISO = toISO(today.getFullYear(), today.getMonth(), today.getDate())

  useEffect(() => {
    if (view === 'days' || !listRef.current) return
    const active = listRef.current.querySelector<HTMLElement>('[data-active="true"]')
    if (!active) return
    listRef.current.scrollTop =
      active.offsetTop - listRef.current.clientHeight / 2 + active.offsetHeight / 2
  }, [view, month.month, month.year])

  const optionClass = (active: boolean) =>
    cn(
      'flex h-9 w-full flex-none items-center rounded-[9px] px-2.5 text-left text-sm transition-colors',
      active
        ? 'bg-primary font-medium text-primary-foreground hover:bg-primary'
        : 'text-ink-2 hover:bg-muted',
    )

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          const base = selected ?? new Date()
          setMonth({ year: base.getFullYear(), month: base.getMonth() })
          setView('days')
        }
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          id={id}
          aria-label={ariaLabel}
          className={cn(
            'flex h-[42px] w-full items-center justify-between gap-2 rounded-[12px] border border-input bg-[var(--surface)] px-3 text-left text-sm text-foreground transition-colors outline-none hover:border-faint focus-visible:border-[var(--ink)] focus-visible:ring-[3px] focus-visible:ring-[var(--surface-3)] data-[state=open]:border-[var(--ink)]',
            className,
          )}
        >
          <span className={cn('truncate', !value && 'text-faint')}>
            {value ? fmt.date(value) : 'Select a date'}
          </span>
          <CalendarDays
            size={15}
            strokeWidth={1.7}
            aria-hidden
            className="flex-none text-muted-foreground"
          />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[130] w-[286px] rounded-[16px] border border-border bg-card p-3 shadow-[var(--shadow-pop)]"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            {view === 'days' ? (
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shift(-1)}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ChevronLeft size={15} strokeWidth={1.8} />
              </button>
            ) : (
              <span className="h-8 w-8" aria-hidden />
            )}

            <div className="flex items-baseline text-sm font-medium text-foreground">
              <button
                type="button"
                aria-label="Choose month"
                aria-expanded={view === 'months'}
                onClick={() => setView(view === 'months' ? 'days' : 'months')}
                className="rounded-full px-1 py-1 transition-colors hover:bg-muted"
              >
                {monthName}
              </button>
              <button
                type="button"
                aria-label="Choose year"
                aria-expanded={view === 'years'}
                onClick={() => setView(view === 'years' ? 'days' : 'years')}
                className="rounded-full px-1 py-1 transition-colors hover:bg-muted"
              >
                {month.year}
              </button>
            </div>

            {view === 'days' ? (
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shift(1)}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ChevronRight size={15} strokeWidth={1.8} />
              </button>
            ) : (
              <span className="h-8 w-8" aria-hidden />
            )}
          </div>

          <div className="relative">
            {/* The day grid always renders, including the adjacent-month days
                that fill six weeks, so the popover height never changes. Both
                kinds of day are selectable. */}
            <div
              className={cn('grid grid-cols-7 gap-[3px]', view !== 'days' && 'invisible')}
              aria-hidden={view !== 'days'}
            >
              {weekdays.map((label) => (
                <div
                  key={label}
                  className="pb-1 text-center text-[12px] font-medium text-muted-foreground"
                >
                  {label}
                </div>
              ))}
              {Array.from({ length: 42 }, (_, index) => {
                const day = index - offset + 1
                // Dates outside the month are real too: clicking one selects
                // it, so the faint edges of the grid stay usable.
                const cell = new Date(month.year, month.month, day)
                const iso = toISO(cell.getFullYear(), cell.getMonth(), cell.getDate())
                const inMonth = day >= 1 && day <= daysInMonth
                const isSelected = iso === value
                const isToday = iso === todayISO
                return (
                  <button
                    key={index}
                    type="button"
                    aria-label={iso}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onChange(iso)
                      setOpen(false)
                    }}
                    className={cn(
                      'grid h-9 place-items-center rounded-[9px] text-[12px] tabular-nums transition-colors hover:bg-muted',
                      inMonth ? 'text-ink-2' : 'text-faint',
                      isSelected &&
                        'bg-primary font-medium text-primary-foreground hover:bg-primary',
                      !isSelected && isToday && 'font-medium text-foreground ring-1 ring-border',
                    )}
                  >
                    {cell.getDate()}
                  </button>
                )
              })}
            </div>

            {view !== 'days' ? (
              <div
                ref={listRef}
                className="absolute inset-0 overflow-y-auto pr-1"
                aria-label={view === 'months' ? 'Months' : 'Years'}
              >
                <div className="flex flex-col gap-0.5">
                  {view === 'months'
                    ? monthOptions.map((option) => (
                        <button
                          key={option.month}
                          type="button"
                          data-active={option.month === month.month}
                          aria-pressed={option.month === month.month}
                          onClick={() => {
                            setMonth({ year: month.year, month: option.month })
                            setView('days')
                          }}
                          className={optionClass(option.month === month.month)}
                        >
                          {option.label}
                        </button>
                      ))
                    : yearOptions.map((year) => (
                        <button
                          key={year}
                          type="button"
                          data-active={year === month.year}
                          aria-pressed={year === month.year}
                          onClick={() => {
                            setMonth({ year, month: month.month })
                            setView('days')
                          }}
                          className={optionClass(year === month.year)}
                        >
                          {year}
                        </button>
                      ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border pt-2.5">
            <button
              type="button"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
              className="rounded-full px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(todayISO)
                setOpen(false)
              }}
              className="rounded-full px-2.5 py-1 text-[12px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              Today
            </button>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
