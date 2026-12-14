import type { Currency, CurrencyDef, DateFormat, NumberLocale } from '../types'

const NOW = new Date()
export const TODAY_DATE = NOW
export const TODAY = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, '0')}-${String(
  NOW.getDate(),
).padStart(2, '0')}`
export const CURRENT_MONTH = TODAY.slice(0, 7)

/** The token shown before an amount: the custom symbol, else the code. */
export function currencySymbol(currency: Currency, currencies: CurrencyDef[]) {
  return currencies.find((def) => def.code === currency)?.symbol?.trim() || currency
}

export interface MoneyOptions {
  locale?: NumberLocale
  decimals?: boolean
  compact?: boolean
  /** Display symbol; the currency code is used when this is blank. */
  symbol?: string
}

export function formatCurrency(amount: number, currency: Currency, options: MoneyOptions = {}) {
  const { locale = 'en-US', decimals, compact, symbol } = options
  const token = (symbol ?? currency).trim() || currency
  const fractionDigits = decimals === false ? 0 : 2
  const number = new Intl.NumberFormat(locale, {
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 1 : fractionDigits,
    minimumFractionDigits: compact ? 0 : fractionDigits,
  }).format(Math.abs(amount))
  // Multi-letter tokens read better with a space: USDT 1,234.56 vs $1,234.56.
  const gap = token.length > 1 ? ' ' : ''
  return `${amount < 0 ? '-' : ''}${token}${gap}${number}`
}

export function formatSigned(
  amount: number,
  currency: Currency,
  sign: 'plus' | 'minus' | 'none',
  options?: MoneyOptions,
) {
  const value = formatCurrency(Math.abs(amount), currency, options)
  if (sign === 'plus') return `+${value}`
  if (sign === 'minus') return `−${value}`
  return value
}

export function parseDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, (month ?? 1) - 1, day ?? 1)
}

export function formatDate(iso: string, format: DateFormat = 'd MMM yyyy') {
  if (!iso) return '—'
  const date = parseDate(iso)
  if (format === 'dd/MM/yyyy') {
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(
      2,
      '0',
    )}/${date.getFullYear()}`
  }
  if (format === 'yyyy-MM-dd') {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0',
    )}-${String(date.getDate()).padStart(2, '0')}`
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatShortDate(iso: string) {
  const date = parseDate(iso)
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

export function formatLongDate(date: Date) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatMonth(month: string, short = false) {
  const [year, m] = month.split('-').map(Number)
  const date = new Date(year, (m ?? 1) - 1, 1)
  return new Intl.DateTimeFormat('en-GB', {
    month: short ? 'short' : 'long',
    year: 'numeric',
  }).format(date)
}

export function monthRange(back = 2, forward = 2, from = CURRENT_MONTH) {
  return Array.from({ length: back + forward + 1 }, (_, index) => shiftMonth(from, index - back))
}

export function shiftMonth(month: string, delta: number) {
  const [year, m] = month.split('-').map(Number)
  const date = new Date(year, (m ?? 1) - 1 + delta, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function monthOf(iso: string) {
  return iso.slice(0, 7)
}

export function daysInMonth(month: string) {
  const [year, m] = month.split('-').map(Number)
  return new Date(year, m ?? 1, 0).getDate()
}

export function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
