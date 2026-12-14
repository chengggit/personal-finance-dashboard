import { useMemo } from 'react'
import { useApp } from '../store'
import {
  currencySymbol,
  formatCurrency,
  formatDate,
  formatMonth,
  formatShortDate,
  formatSigned,
  type MoneyOptions,
} from './format'

export function useFormat() {
  const {
    state: { settings, currencies },
  } = useApp()
  const locale = settings.numberLocale
  const currency = settings.currency

  return useMemo(() => {
    const symbol = currencySymbol(currency, currencies)

    return {
      currency,
      currencyCode: currency,
      symbol,
      locale,
      /** Formats an amount in the workspace currency. */
      money: (amount: number, options?: MoneyOptions) =>
        formatCurrency(amount, currency, { locale, symbol, ...options }),
      compact: (amount: number) =>
        formatCurrency(amount, currency, { locale, symbol, compact: true }),
      /** Short axis labels, e.g. $8K. */
      axisValue: (amount: number) =>
        formatCurrency(amount, currency, { locale, symbol, compact: true }),
      /** Signed amount with the sign derived from the value: +income, −expense. */
      signed: (amount: number, options?: MoneyOptions) =>
        formatSigned(amount, currency, amount > 0 ? 'plus' : amount < 0 ? 'minus' : 'none', {
          locale,
          symbol,
          ...options,
        }),
      date: (iso: string) => formatDate(iso, settings.dateFormat),
      shortDate: (iso: string) => formatShortDate(iso),
      month: (month: string, short = false) => formatMonth(month, short),
    }
  }, [currency, currencies, locale, settings.dateFormat])
}
