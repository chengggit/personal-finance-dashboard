import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ReceiptText,
  type LucideIcon,
} from 'lucide-react'
import { iconFor } from '../lib/icons'
import { cn } from '@/lib/utils'
import { currencySymbol, formatSigned } from '../lib/format'
import { useApp } from '../store'
import type { Category, Transaction, TxType } from '../types'

export function CategoryMark({ category, size = 28 }: { category?: Category; size?: number }) {
  const Icon = iconFor(category?.icon ?? 'Shapes')
  return (
    <span
      className="grid flex-none place-items-center"
      style={{
        width: size,
        height: size,
        borderRadius: size >= 48 ? 10 : 7,
        color: category?.color ?? 'var(--muted)',
        background: `color-mix(in srgb, ${category?.color ?? '#8c877d'} 12%, var(--surface))`,
      }}
      aria-hidden
    >
      <Icon size={size * 0.52} strokeWidth={1.7} />
    </span>
  )
}

export function CategoryLabel({
  category,
  dot = true,
  className,
}: {
  category?: Category
  /** Set false to render text only (no color dot). */
  dot?: boolean
  className?: string
}) {
  if (!category) {
    return (
      <span className={cn('text-[12px] whitespace-nowrap text-faint', className)}>
        Uncategorised
      </span>
    )
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[6px] text-[12px] whitespace-nowrap text-ink-2',
        className,
      )}
    >
      {dot ? (
        <i
          className="h-[6px] w-[6px] flex-none rounded-full"
          style={{ background: category.color }}
          aria-hidden
        />
      ) : null}
      {category.name}
    </span>
  )
}

const typeIcons: Record<TxType, LucideIcon> = {
  expense: ArrowUpRight,
  income: ArrowDownLeft,
  transfer: ArrowLeftRight,
}

export function TypeMark({ type }: { type: TxType }) {
  const Icon = typeIcons[type]
  return (
    <span
      className={cn(
        // Matches CategoryMark's 28px chip so description text lines up
        // whether the row shows a type mark or a category mark.
        'grid h-7 w-7 flex-none place-items-center rounded-[7px] bg-muted text-muted-foreground',
        type === 'income' && 'bg-[var(--accent-soft)] text-income',
        type === 'expense' && 'text-ink-2',
      )}
      aria-hidden
    >
      <Icon size={14} strokeWidth={1.8} />
    </span>
  )
}

export function ReceiptMark({ transaction }: { transaction: Transaction }) {
  const receipt = transaction.receipt
  if (!receipt || (!receipt.image && !receipt.items?.length)) return null
  const count = receipt.items?.length ?? 0
  const label = count
    ? `Receipt: ${count} ${count === 1 ? 'item' : 'items'}`
    : 'Receipt photo attached'
  return (
    <span className="inline-flex flex-none items-center text-muted-foreground" title={label}>
      <ReceiptText size={13} strokeWidth={1.8} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function TxAmount({
  transaction,
  signed = true,
  className,
}: {
  transaction: Transaction
  signed?: boolean
  className?: string
}) {
  const {
    state: { settings, currencies },
  } = useApp()
  const sign =
    signed && transaction.type !== 'transfer'
      ? transaction.type === 'income'
        ? 'plus'
        : 'minus'
      : 'none'
  return (
    <span
      className={cn(
        'text-xs font-medium whitespace-nowrap tabular-nums',
        // Credits green, debits red, transfers stay neutral — colour carries
        // the direction of money in every table.
        transaction.type === 'income' && 'text-income',
        transaction.type === 'expense' && 'text-expense',
        transaction.type === 'transfer' && 'text-muted-foreground',
        className,
      )}
    >
      {formatSigned(transaction.amount, settings.currency, sign, {
        locale: settings.numberLocale,
        symbol: currencySymbol(settings.currency, currencies),
      })}
    </span>
  )
}
