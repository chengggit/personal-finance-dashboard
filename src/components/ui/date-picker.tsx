import { useState } from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useApp } from '../../store'
import { useFormat } from '../../lib/useFormat'
import { parseDate } from '../../lib/format'

const pad = (value: number) => String(value).padStart(2, '0')
const toISO = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`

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
  const monthLabel = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
  }).format(first)

  const shift = (delta: number) => {
    const next = new Date(month.year, month.month + delta, 1)
    setMonth({ year: next.getFullYear(), month: next.getMonth() })
  }

  const today = new Date()
  const todayISO = toISO(today.getFullYear(), today.getMonth(), today.getDate())

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          const base = selected ?? new Date()
          setMonth({ year: base.getFullYear(), month: base.getMonth() })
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
          className="z-[130] w-[286px] rounded-[16px] border border-border bg-card p-3 shadow-[var(--shadow-pop)]"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shift(-1)}
              className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft size={15} strokeWidth={1.8} />
            </button>
            <span className="text-sm font-medium text-foreground">{monthLabel}</span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shift(1)}
              className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronRight size={15} strokeWidth={1.8} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-[3px]">
            {weekdays.map((label) => (
              <div
                key={label}
                className="pb-1 text-center text-[12px] font-medium text-muted-foreground"
              >
                {label}
              </div>
            ))}
            {Array.from({ length: offset }, (_, index) => (
              <div key={`gap-${index}`} aria-hidden />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1
              const iso = toISO(month.year, month.month, day)
              const isSelected = iso === value
              const isToday = iso === todayISO
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={iso}
                  aria-pressed={isSelected}
                  onClick={() => {
                    onChange(iso)
                    setOpen(false)
                  }}
                  className={cn(
                    'grid h-9 place-items-center rounded-[9px] text-[12px] tabular-nums transition-colors',
                    isSelected
                      ? 'bg-primary font-medium text-primary-foreground'
                      : 'text-ink-2 hover:bg-muted',
                    !isSelected && isToday && 'font-medium text-foreground ring-1 ring-border',
                  )}
                >
                  {day}
                </button>
              )
            })}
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
