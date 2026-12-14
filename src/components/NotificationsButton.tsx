import { useRef, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Bell, PiggyBank, TriangleAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { cn } from '@/lib/utils'
import { useDismiss } from '../hooks/useDismiss'

/**
 * Notifications bell for the top bar. The panel opens on click and
 * dismisses on outside click or Escape.
 */
export function NotificationsButton() {
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState<string[]>([])
  const wrapRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  useDismiss(wrapRef, () => setOpen(false), open)

  const items = [
    {
      id: 'housing',
      icon: TriangleAlert,
      tone: 'warning',
      title: 'Housing is at 85% of its budget',
      meta: '10 minutes ago',
      path: '/plan?tab=budgets',
    },
    {
      id: 'japan',
      icon: PiggyBank,
      tone: 'positive',
      title: 'Japan trip has passed 70%',
      meta: '2 hours ago',
      path: '/plan?tab=savings',
    },
    {
      id: 'rent',
      icon: ArrowUpRight,
      tone: 'neutral',
      title: 'Rent payment recorded',
      meta: '1 December · $1,450.00',
      path: '/transactions',
    },
    {
      id: 'freelance',
      icon: ArrowDownLeft,
      tone: 'positive',
      title: 'Freelance payment received',
      meta: '8 December · $1,100.00',
      path: '/transactions',
    },
  ]
  const unread = items.length - read.length

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        className={cn(
          'relative grid h-[38px] w-[38px] flex-none place-items-center rounded-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
          open && 'bg-muted text-foreground',
        )}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((current) => !current)}
      >
        <Bell size={17} strokeWidth={1.7} aria-hidden />
        {unread > 0 ? (
          <span
            className="absolute top-2 right-[9px] h-[5px] w-[5px] rounded-full border-[1.5px] border-background bg-[var(--expense)]"
            aria-hidden
          />
        ) : null}
      </button>
      {open ? (
        <div
          className="absolute top-[calc(100%+8px)] right-0 z-[55] w-[370px] overflow-hidden rounded-[18px] border border-border bg-card shadow-[var(--shadow-pop)] max-[760px]:fixed max-[760px]:top-[66px] max-[760px]:right-3 max-[760px]:left-3 max-[760px]:w-auto max-[560px]:right-2 max-[560px]:left-2"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border px-[18px] pt-4 pb-[13px]">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {unread > 0 ? `${unread} unread` : 'You are all caught up'}
              </p>
            </div>
            <button
              type="button"
              className="inline-flex flex-none items-center gap-1 py-0.5 text-[12px] font-medium whitespace-nowrap text-ink-2 transition-colors hover:text-foreground hover:underline hover:underline-offset-[3px] disabled:text-faint disabled:no-underline disabled:hover:text-faint"
              onClick={() => setRead(items.map((item) => item.id))}
              disabled={unread === 0}
            >
              Mark all read
            </button>
          </div>
          <div className="flex flex-col">
            {items.map((item) => {
              const Icon = item.icon
              const isRead = read.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    'flex w-full items-start gap-3 border-b border-border bg-transparent px-[18px] py-[13px] text-left transition-colors last:border-b-0 hover:bg-muted',
                    isRead && 'opacity-[0.62]',
                  )}
                  onClick={() => {
                    setRead((current) =>
                      current.includes(item.id) ? current : [...current, item.id],
                    )
                    setOpen(false)
                    navigate(item.path)
                  }}
                >
                  <span
                    className={cn(
                      'grid h-[34px] w-[34px] flex-none place-items-center rounded-[11px] bg-muted text-ink-2',
                      item.tone === 'warning' && 'bg-[var(--warning-soft)] text-warning',
                    )}
                  >
                    <Icon size={15} strokeWidth={1.7} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block text-sm leading-[1.4] font-medium text-foreground">
                      {item.title}
                    </strong>
                    <span className="mt-0.5 block text-[12px] text-muted-foreground">
                      {item.meta}
                    </span>
                  </span>
                  {!isRead ? (
                    <i
                      className="mt-[5px] h-[5px] w-[5px] flex-none rounded-full bg-[var(--expense)]"
                      aria-hidden
                    />
                  ) : null}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            className="w-full px-[18px] py-3 text-left text-[12px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={() => {
              setOpen(false)
              navigate('/settings')
            }}
          >
            Notification settings
          </button>
        </div>
      ) : null}
    </div>
  )
}
