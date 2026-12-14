import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * Form field wrapper (label + control + hint/error) matching the final
 * legacy `.field` metrics.
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: ReactNode
  error?: string | null
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <label
        className="mb-[7px] block text-[12px] font-medium tracking-normal text-ink-2"
        htmlFor={htmlFor}
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-[12px] leading-[1.45] text-[var(--danger)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] leading-[1.45] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}
