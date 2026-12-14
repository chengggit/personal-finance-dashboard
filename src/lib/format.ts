import type { Currency, DateFormat, NumberLocale } from '../types'

export const FX_EUR = 0.92
export const TODAY = '2026-12-13'
export const CURRENT_MONTH = '2026-12'
export const TODAY_DATE = new Date(2026, 11, 13, 9, 42)

export const toUSD = (amount: number, currency: Currency) =>
  currency === 'USD' ? amount : amount / FX_EUR

export const fromUSD = (amountUSD: number, currency: Currency) =>
  currency === 'USD' ? amountUSD : amountUSD * FX_EUR

export interface MoneyOptions {
  locale?: NumberLocale
  decimals?: boolean
  compact?: boolean
}

export function formatCurrency(amount: number, currency: Currency, options: MoneyOptions = {}) {
  const { locale = 'en-US', decimals, compact } = options
  const maximumFractionDigits = decimals === false ? 0 : 2
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: currency === 'USD' ? 'narrowSymbol' : 'symbol',
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 1 : maximumFractionDigits,
    minimumFractionDigits: compact ? 0 : maximumFractionDigits,
  }).format(amount)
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
