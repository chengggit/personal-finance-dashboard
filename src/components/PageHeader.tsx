import { useEffect, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUI } from '../ui'

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  documentTitle,
  searchLabel = 'Search',
  variant = 'default',
}: {
  eyebrow?: string
  title: string
  subtitle: ReactNode
  actions?: ReactNode
  documentTitle?: string
  searchLabel?: string
  /**
   * The dashboard header historically differs from other pages (tracked
   * uppercase eyebrow, wider pill search, bottom-aligned actions).
   * `variant="dashboard"` reproduces that treatment.
   */
  variant?: 'default' | 'dashboard'
}) {
  const { openSearch } = useUI()
  const isDashboard = variant === 'dashboard'

  useEffect(() => {
    document.title = documentTitle ?? title
  }, [documentTitle, title])

  return (
    <header
      className={cn(
        'mb-5 flex flex-col gap-[14px] min-[761px]:mb-8 min-[761px]:flex-row min-[761px]:justify-between min-[761px]:gap-7',
        isDashboard ? 'min-[761px]:items-end' : 'min-[761px]:items-start',
      )}
    >
      <div className="min-w-0">
        {eyebrow ? (
          isDashboard ? (
            <p className="mb-[9px] text-[12px] font-medium tracking-[0.12em] text-muted-foreground uppercase max-[760px]:text-[12px] max-[760px]:tracking-[0.1em]">
              {eyebrow}
            </p>
          ) : (
            <p className="mb-[7px] font-sans text-[14px] font-medium text-muted-foreground">
              {eyebrow}
            </p>
          )
        ) : null}
        <h1 className="mt-0 font-serif text-[24px] leading-[1.05] font-normal tracking-[-0.02em] text-foreground min-[761px]:text-[44px] min-[1181px]:text-[48px] min-[1181px]:leading-none">
          {title}
        </h1>
        <p
          className={cn(
            'mt-[9px] text-[16px] leading-[1.6] text-muted-foreground',
            isDashboard ? 'max-w-[560px]' : 'max-w-[620px]',
          )}
        >
          {subtitle}
        </p>
      </div>
      <div
        className={cn(
          'flex flex-none flex-wrap items-center justify-end gap-[10px] max-[760px]:w-full max-[760px]:justify-start [&>.btn]:max-[760px]:flex-1',
          isDashboard && 'min-[761px]:gap-3',
        )}
      >
        <div className="flex items-center gap-[6px] max-[900px]:hidden">
          <button
            type="button"
            onClick={openSearch}
            aria-keyshortcuts="Meta+K Control+K"
            className={cn(
              'inline-flex items-center gap-[7px] border border-border bg-card text-left text-muted-foreground shadow-card transition-colors hover:border-[var(--line-strong)] hover:text-ink-2',
              isDashboard
                ? 'h-[42px] w-[280px] rounded-full px-[10px] pl-[15px] text-[14px] min-[901px]:max-[1100px]:w-10 min-[901px]:max-[1100px]:justify-center min-[901px]:max-[1100px]:p-0 min-[901px]:max-[1100px]:[&>kbd]:hidden min-[901px]:max-[1100px]:[&>span]:hidden'
                : 'h-10 w-[206px] rounded-full px-[9px] pl-[13px] text-[12px]',
            )}
          >
            <Search size={15} strokeWidth={1.8} aria-hidden className="flex-none" />
            <span className="min-w-0 flex-1 truncate">{searchLabel}</span>
            <kbd className="ml-auto flex-none rounded-[6px] border border-border bg-muted px-[6px] py-[2px] font-sans text-[10px] leading-[1.5] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </button>
        </div>
        {actions}
      </div>
    </header>
  )
}
