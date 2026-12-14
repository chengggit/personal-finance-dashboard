import { cn } from '@/lib/utils'

const toneFill = {
  // Darker than plain --muted: at small heights a mid-grey fill reads thinner
  // than a black one of identical height (irradiation illusion), so the
  // neutral tone is mixed toward ink to match the perceived weight.
  neutral: 'bg-[color-mix(in_srgb,var(--muted)_50%,var(--ink))]',
  positive: 'bg-income',
  warning: 'bg-warning',
  danger: 'bg-expense',
  light: 'bg-[var(--panel-fill)]',
  ink: 'bg-foreground',
  // For bars sitting on an inverted (ink) surface: follows the text colour.
  inverse: 'bg-background',
} as const

/**
 * Progress bar. `value` is a fraction (0–1). Visual values mirror the
 * legacy `.progress` styles in styles.css.
 */
export function Progress({
  value,
  tone = 'neutral',
  height = 'md',
  label,
  className,
}: {
  value: number
  tone?: keyof typeof toneFill
  height?: 'sm' | 'md'
  label?: string
  className?: string
}) {
  const width = Math.max(0, Math.min(100, value * 100))
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
      aria-label={label}
      className={cn(
        'relative w-full overflow-hidden rounded-full',
        // Track uses a tinted ink mix (instead of near-white --surface-3) so the
        // full-width bar outline stays visible: at 5px, a near-white track
        // vanishes and only the fill segment registers, making darker fills
        // look thicker than grey ones despite identical heights.
        tone === 'light'
          ? 'bg-[var(--panel-track)]'
          : tone === 'inverse'
            ? 'bg-background/20'
            : 'bg-[color-mix(in_srgb,var(--ink)_18%,var(--surface))]',
        height === 'sm' ? 'h-[6px]' : 'h-2',
        className,
      )}
    >
      <span
        className={cn(
          'block h-full rounded-[inherit] transition-[width] duration-[350ms]',
          toneFill[tone],
        )}
        style={{ width: `${width}%` }}
      />
    </div>
  )
}
