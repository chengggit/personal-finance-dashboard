import { useMemo } from 'react'
import { useApp } from '../store'
import type { Currency } from '../types'
import {
  formatCurrency,
  formatDate,
  formatMonth,
  formatShortDate,
  formatSigned,
  fromUSD,
  toUSD,
  type MoneyOptions,
} from './format'

export function useFormat() {
  const {
    state: { settings },
  } = useApp()
  const locale = settings.numberLocale
  const primary = settings.primaryCurrency
  const secondary = settings.secondaryCurrency

  return useMemo(
    () => ({
      primary,
      secondary,
      locale,
      /** Formats a USD-normalised amount in the user's preferred display currency. */
      money: (amountUSD: number, options?: MoneyOptions) =>
        formatCurrency(fromUSD(amountUSD, primary), primary, {
          locale,
          ...options,
        }),
      /** Formats an amount in its native currency. */
      native: (amount: number, currency: Currency, options?: MoneyOptions) =>
        formatCurrency(amount, currency, { locale, ...options }),
      compactUSD: (amountUSD: number) =>
        formatCurrency(fromUSD(amountUSD, primary), primary, {
          locale,
          compact: true,
        }),
      /** Short axis labels: $8K in USD, €7.4K in EUR. */
      axisValue: (amountUSD: number) => {
        const value = fromUSD(amountUSD, primary)
        if (primary === 'USD') {
          return formatCurrency(value, 'USD', { locale, compact: true })
        }
        return new Intl.NumberFormat(locale, {
          notation: 'compact',
          maximumFractionDigits: 1,
        }).format(value)
      },
      signedUSD: (amountUSD: number, sign: 'plus' | 'minus' | 'none', options?: MoneyOptions) =>
        formatSigned(fromUSD(amountUSD, primary), primary, sign, {
          locale,
          ...options,
        }),
      date: (iso: string) => formatDate(iso, settings.dateFormat),
      shortDate: (iso: string) => formatShortDate(iso),
      month: (month: string, short = false) => formatMonth(month, short),
      toDisplay: (amountUSD: number) => fromUSD(amountUSD, primary),
      fromDisplay: (amount: number) => toUSD(amount, primary),
      currencyCode: primary,
      secondaryCode: secondary,
    }),
    [locale, primary, secondary, settings.dateFormat],
  )
}
