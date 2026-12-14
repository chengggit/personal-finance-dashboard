import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
}

/**
 * Segmented control. Visual values mirror the legacy `.segmented` styles
 * in styles.css (including the ≤760px height bump and the compact size).
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  full,
  size = 'default',
  className,
}: {
  options: Array<SegmentedOption<T>>
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  full?: boolean
  size?: 'default' | 'compact'
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-[2px] rounded-full border border-border bg-muted p-[2px]',
        size === 'default' ? 'h-[34px] max-[760px]:h-[38px]' : 'h-[27px] max-[760px]:h-[30px]',
        full && 'flex w-full',
        className,
      )}
    >
      {options.map((option) => {
        const Icon = option.icon
        const active = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center justify-center gap-[5px] rounded-full border border-transparent bg-transparent font-medium whitespace-nowrap text-muted-foreground transition-[background,color,border-color,box-shadow] duration-[130ms] hover:text-[var(--ink-2)]',
              size === 'default'
                ? 'h-[28px] px-[10px] text-[12px] max-[760px]:h-8'
                : 'h-[21px] px-[7px] text-[10px] max-[760px]:h-[24px]',
              full && 'flex-1',
              active &&
                'border-border bg-card text-foreground shadow-[0_1px_1px_rgba(16,24,40,0.04)]',
            )}
          >
            {Icon ? <Icon size={14} strokeWidth={1.8} aria-hidden /> : null}
            <span>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
