import { useEffect, useRef } from 'react'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown, Search, Settings } from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { AppMark } from './AppMark'
import { NotificationsButton } from './NotificationsButton'
import { useUI } from '../ui'
import { cn } from '@/lib/utils'
import { planSections, resolvePlanSection } from '@/lib/plan'

const navItems = [
  { to: '/', label: 'Overview', plan: false },
  { to: '/analytics', label: 'Analytics', plan: false },
  { to: '/plan', label: 'Plan', plan: true },
  { to: '/transactions', label: 'Transactions', plan: false },
  { to: '/accounts', label: 'Accounts', plan: false },
]

const pillClass = (isActive: boolean) =>
  cn(
    'flex-none rounded-full px-3.5 py-[7px] text-sm font-medium whitespace-nowrap transition-colors',
    isActive
      ? 'bg-card text-foreground shadow-card'
      : 'text-muted-foreground hover:text-foreground',
  )

const iconButtonClass =
  'grid h-9 w-9 flex-none place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'

/**
 * Top navigation bar (replaces the sidebar). Frosted glass: translucent
 * surface token with backdrop blur, so it picks up the page beneath it
 * and follows the light/dark theme automatically.
 *
 * Plan is a section switcher rather than a separate page: "Plan /Budgets"
 * opens the folded pages (budgets, savings, categories).
 */
export function TopNav() {
  const { openSearch } = useUI()
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const navRef = useRef<HTMLElement>(null)

  const onPlan = location.pathname === '/plan'
  const section = resolvePlanSection(params.get('tab'))
  const currentSection = planSections.find((item) => item.value === section) ?? planSections[0]
  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname === to

  // Keep the active pill visible when the nav strip overflows (small screens).
  useEffect(() => {
    const container = navRef.current
    const active = container?.querySelector<HTMLElement>('[data-nav-active="true"]')
    if (!container || !active || container.scrollWidth <= container.clientWidth) return
    // offsetLeft is relative to the sticky header (offsetParent), so
    // subtract the container's own offset to get the position within it.
    const left =
      active.offsetLeft - container.offsetLeft - (container.clientWidth - active.clientWidth) / 2
    container.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [location.pathname, section])

  return (
    <header className="sticky top-0 z-40 border-b border-[color-mix(in_srgb,var(--line)_75%,transparent)] bg-[color-mix(in_srgb,var(--surface)_68%,transparent)] backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 w-full max-w-[1500px] items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-9">
        <Link
          to="/"
          className="flex flex-none items-center gap-2.5 text-foreground"
          aria-label="Dashboard home"
        >
          <AppMark size={32} />
          <span className="truncate font-serif text-[24px] leading-none tracking-[-0.025em] max-[479px]:hidden">
            Dashboard
          </span>
        </Link>

        <nav
          ref={navRef}
          aria-label="Main navigation"
          className="mx-1 flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-1 overflow-x-auto px-1 py-1 sm:mx-3 [&::-webkit-scrollbar]:hidden"
        >
          {navItems.map((item) =>
            item.plan ? (
              <div
                key={item.to}
                data-nav-active={onPlan ? 'true' : undefined}
                // `pillClass` ends up without `display: flex` (tailwind-merge
                // resolves `flex` against `flex-none`), so add it back here.
                className={cn(pillClass(onPlan), 'flex items-center gap-1.5')}
              >
                <Link
                  to={`/plan?tab=${planSections[0].value}`}
                  className="flex items-center rounded-l-full"
                >
                  Plan
                </Link>
                <DropdownMenuPrimitive.Root>
                  <DropdownMenuPrimitive.Trigger asChild>
                    <button
                      type="button"
                      aria-label={`Change plan section, current section ${currentSection.label}`}
                      className="flex items-center gap-1.5 rounded-r-full"
                    >
                      <span
                        className={cn(
                          'font-normal',
                          onPlan ? 'text-muted-foreground' : 'text-faint',
                        )}
                      >
                        /{currentSection.label}
                      </span>
                      <ChevronDown size={14} strokeWidth={1.8} aria-hidden className="opacity-70" />
                    </button>
                  </DropdownMenuPrimitive.Trigger>
                  <DropdownMenuPrimitive.Portal>
                    <DropdownMenuPrimitive.Content
                      align="start"
                      sideOffset={6}
                      className="z-[120] w-[268px] rounded-[16px] border border-border bg-card p-1.5 shadow-[var(--shadow-pop)]"
                    >
                      {planSections.map((entry) => {
                        const isCurrent = entry.value === section
                        return (
                          <DropdownMenuPrimitive.Item
                            key={entry.value}
                            onSelect={() => navigate(`/plan?tab=${entry.value}`)}
                            className={cn(
                              'flex cursor-pointer items-start gap-2 rounded-[11px] px-3 py-2.5 outline-none data-[highlighted]:bg-muted',
                              isCurrent && 'bg-muted/60',
                            )}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-foreground">
                                {entry.label}
                              </span>
                              <span className="mt-0.5 block text-[12px] text-muted-foreground">
                                {entry.description}
                              </span>
                            </span>
                            {isCurrent ? (
                              <Check
                                size={15}
                                strokeWidth={2}
                                aria-hidden
                                className="mt-1 flex-none"
                              />
                            ) : null}
                          </DropdownMenuPrimitive.Item>
                        )
                      })}
                    </DropdownMenuPrimitive.Content>
                  </DropdownMenuPrimitive.Portal>
                </DropdownMenuPrimitive.Root>
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive: active }) => pillClass(active)}
                data-nav-active={isActive(item.to) ? 'true' : undefined}
              >
                {item.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex flex-none items-center gap-1.5">
          <button
            type="button"
            className={iconButtonClass}
            aria-label="Search"
            onClick={openSearch}
          >
            <Search size={17} strokeWidth={1.7} aria-hidden />
          </button>
          <NotificationsButton />
          <NavLink
            to="/settings"
            aria-label="Settings"
            title="Settings"
            className={({ isActive: active }) =>
              cn(iconButtonClass, active && 'bg-card text-foreground shadow-card hover:bg-card')
            }
          >
            <Settings size={17} strokeWidth={1.7} aria-hidden />
          </NavLink>
        </div>
      </div>
    </header>
  )
}
