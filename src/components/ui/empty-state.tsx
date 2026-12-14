import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * Empty state matching the final legacy `.empty` metrics.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact,
  className,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  compact?: boolean
  className?: string
}) {
  return (
    <div className={cn('px-6 py-16 text-center', compact && 'px-4 py-[30px]', className)}>
      <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-[14px] border border-border bg-muted text-muted-foreground">
        <Icon size={18} strokeWidth={1.6} aria-hidden />
      </span>
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <p className="mx-auto mt-1 max-w-[330px] text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
