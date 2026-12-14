import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface StatItem {
  label: string
  value: string
  meta: string
  delta?: {
    direction: 'up' | 'down'
    label: string
    positive: boolean
  }
}

export function SummaryStrip({ stats, className }: { stats: StatItem[]; className?: string }) {
  return (
    <section
      className={cn(
        'grid grid-cols-2 overflow-hidden rounded-[20px] border border-border bg-card shadow-card min-[1181px]:grid-cols-4',
        className,
      )}
      aria-label="Financial summary"
    >
      {stats.map((stat, index) => {
        const DeltaIcon = stat.delta?.direction === 'up' ? ArrowUpRight : ArrowDownRight
        return (
          <div
            className={cn(
              'relative min-w-0 p-6 min-[761px]:p-8',
              // Dividers are pseudo-elements inset from the card edges, so
              // they stop short of the rounded corners instead of touching.
              index % 2 === 0 &&
                'max-[1180px]:after:absolute max-[1180px]:after:top-6 max-[1180px]:after:right-0 max-[1180px]:after:bottom-6 max-[1180px]:after:w-px max-[1180px]:after:bg-border',
              index < 2 &&
                'max-[1180px]:before:absolute max-[1180px]:before:right-6 max-[1180px]:before:bottom-0 max-[1180px]:before:left-6 max-[1180px]:before:h-px max-[1180px]:before:bg-border',
              index > 0 &&
                'min-[1181px]:before:absolute min-[1181px]:before:top-8 min-[1181px]:before:bottom-8 min-[1181px]:before:left-0 min-[1181px]:before:w-px min-[1181px]:before:bg-border',
            )}
            key={stat.label}
          >
            <div className="flex min-h-6 items-center gap-2.5">
              <span className="text-sm font-medium text-muted-foreground">{stat.label}</span>
            </div>
            <p className="mt-3 truncate font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.018em] text-foreground tabular-nums">
              {stat.value}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {stat.delta ? (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 text-[12px] font-medium whitespace-nowrap tabular-nums',
                    stat.delta.positive ? 'text-income' : 'text-expense',
                  )}
                >
                  <DeltaIcon size={12} strokeWidth={2} aria-hidden />
                  {stat.delta.label}
                </span>
              ) : null}
              <span className="text-sm leading-[1.4] text-muted-foreground">{stat.meta}</span>
            </div>
          </div>
        )
      })}
    </section>
  )
}
