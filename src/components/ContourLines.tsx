import { cn } from '@/lib/utils'

/**
 * Decorative contour lines for the ink surfaces (dashboard hero, savings
 * banner). The stroke follows `currentColor`, so the caller sets the tint.
 */
export function ContourLines({ className }: { className?: string }) {
  return (
    <svg
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
      viewBox="0 0 1200 280"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d="M -20 60 C 320 0 760 5 1240 45" fill="none" stroke="currentColor" strokeWidth={1} />
      <path
        d="M 610 -20 C 770 40 990 70 1240 80"
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <path
        d="M -20 215 C 320 185 760 140 1240 95"
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <path
        d="M 700 -20 C 860 70 1060 105 1240 115"
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
    </svg>
  )
}
