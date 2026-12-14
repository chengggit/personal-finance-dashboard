import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { MoreHorizontal, type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

export interface MenuItem {
  label: string
  icon?: LucideIcon
  onSelect: () => void
  danger?: boolean
}

export function ActionMenu({
  items,
  label = 'More options',
  align = 'right',
}: {
  items: MenuItem[]
  label?: string
  align?: 'left' | 'right'
}) {
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          className="grid h-[30px] w-[30px] flex-none place-items-center rounded-[9px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=open]:bg-muted data-[state=open]:text-foreground max-[1180px]:h-[34px] max-[1180px]:w-[34px]"
        >
          <MoreHorizontal size={16} strokeWidth={1.8} aria-hidden />
        </button>
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align={align === 'left' ? 'start' : 'end'}
          sideOffset={4}
          className="z-[60] min-w-[170px] rounded-[8px] border border-border bg-card p-1 shadow-[var(--shadow-pop)]"
        >
          {items.map((item) => {
            const Icon = item.icon
            return (
              <DropdownMenuPrimitive.Item
                key={item.label}
                onSelect={item.onSelect}
                className={cn(
                  'flex h-[34px] cursor-pointer items-center gap-2 rounded-[8px] px-[9px] text-[12px] font-medium outline-none data-[highlighted]:bg-muted',
                  item.danger
                    ? 'text-[var(--danger)] data-[highlighted]:bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))] data-[highlighted]:text-[var(--danger)]'
                    : 'text-ink-2 data-[highlighted]:text-foreground',
                )}
              >
                {Icon ? <Icon size={14} strokeWidth={1.7} aria-hidden /> : null}
                <span>{item.label}</span>
              </DropdownMenuPrimitive.Item>
            )
          })}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  )
}
