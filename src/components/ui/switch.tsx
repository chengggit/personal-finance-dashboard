import { cn } from '@/lib/utils'

/**
 * Toggle switch mirroring the final legacy `.switch` metrics
 * (40×24 track, 18px thumb, ink when on).
 */
export function Switch({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  className?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-10 flex-none rounded-full border border-input bg-[var(--surface-3)] transition-colors duration-150',
        checked && 'border-primary bg-primary',
        className,
      )}
    >
      <span
        className={cn(
          'absolute top-[2px] left-[2px] h-[18px] w-[18px] rounded-full bg-[var(--surface)] shadow-[0_1px_2px_rgba(16,24,40,0.18)] transition-transform duration-150',
          checked && 'translate-x-4 bg-background',
        )}
      />
    </button>
  )
}
