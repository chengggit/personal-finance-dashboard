import * as React from 'react'
import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'

interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface SelectProps {
  options: SelectOption[]
  value?: string
  defaultValue?: string
  /** Emulates the native change event so call sites keep using event.target.value. */
  onChange?: (event: { target: { value: string } }) => void
  id?: string
  name?: string
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

// Radix Select rejects empty item values, but several call sites use '' for
// an unset choice, so it is swapped for a sentinel on the way in and out.
const EMPTY = '__empty__'
const toRadix = (value: string) => (value === '' ? EMPTY : value)
const fromRadix = (value: string) => (value === EMPTY ? '' : value)

/**
 * Select with a fully styled menu (Radix listbox) instead of the OS-rendered
 * native popup, which cannot be themed. Keeps the previous props API.
 */
export function Select({
  options,
  value,
  defaultValue,
  onChange,
  id,
  name,
  disabled,
  className,
  'aria-label': ariaLabel,
}: SelectProps) {
  const isControlled = value !== undefined
  const [inner, setInner] = React.useState(defaultValue ?? '')
  const current = isControlled ? (value as string) : inner
  const selected = options.find((option) => option.value === current)

  return (
    <div className={cn('relative inline-flex min-w-0 items-center', className)}>
      <SelectPrimitive.Root
        value={toRadix(current)}
        onValueChange={(next) => {
          const resolved = fromRadix(next)
          if (!isControlled) setInner(resolved)
          onChange?.({ target: { value: resolved } })
        }}
        disabled={disabled}
        name={name}
      >
        <SelectPrimitive.Trigger
          id={id}
          aria-label={ariaLabel}
          className="flex h-10 w-full min-w-[100px] cursor-pointer items-center justify-between gap-2 rounded-[12px] border border-input bg-[var(--surface)] pr-3 pl-3 text-left text-sm text-ink-2 shadow-none transition-colors outline-none hover:border-faint focus-visible:border-[var(--ink)] focus-visible:ring-[3px] focus-visible:ring-[var(--surface-3)] disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground data-[placeholder]:text-faint max-[760px]:h-[42px]"
        >
          <span className="min-w-0 truncate">
            <SelectPrimitive.Value placeholder={selected?.label ?? 'Select…'} />
          </span>
          <SelectPrimitive.Icon asChild>
            <ChevronDown
              size={14}
              strokeWidth={1.8}
              aria-hidden
              className="flex-none text-muted-foreground"
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className="z-[120] max-h-[var(--radix-select-content-available-height)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[14px] border border-border bg-card p-1 shadow-[var(--shadow-pop)]"
          >
            {/* Capped at exactly 8 rows (36px each) so the panel scrolls
                rather than growing over the page, and never ends mid-item. */}
            <SelectPrimitive.Viewport className="max-h-[288px] min-w-full overflow-y-auto">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={toRadix(option.value)}
                  disabled={option.disabled}
                  className="flex cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-2 text-sm whitespace-nowrap text-ink-2 outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-45 data-[highlighted]:bg-muted data-[highlighted]:text-foreground"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="ml-auto flex-none text-foreground">
                    <Check size={14} strokeWidth={2} aria-hidden />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  )
}
