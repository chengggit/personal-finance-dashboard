import * as React from 'react'

import { cn } from '@/lib/utils'

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[44px] w-full rounded-[12px] border border-input bg-[var(--surface)] px-3 py-[11px] text-sm text-foreground shadow-none placeholder:text-faint hover:border-faint focus-visible:border-[var(--ink)] focus-visible:ring-[3px] focus-visible:ring-[var(--surface-3)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = 'Textarea'

export { Textarea }
