import { useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Database, Download, Moon, Monitor, RefreshCcw, Sun, Upload } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { Button, Card, Input, Segmented, Select, Switch, ConfirmDialog } from '@/components/ui'
import { cn } from '@/lib/utils'

import { useApp } from '../store'
import { TODAY, formatCurrency, formatDate, fromUSD } from '../lib/format'
import type { AppState, Currency, DateFormat, NumberLocale, ThemeMode } from '../types'

const themeOptions: Array<{
  value: ThemeMode
  label: string
  icon: typeof Sun
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

const microClass = 'font-sans text-xs font-medium tracking-[0.01em] text-muted-foreground'
const selectClass = 'max-[760px]:w-full min-[761px]:min-w-[220px]'
const actionButtonClass = 'h-10 px-4 text-[12px] font-medium'

function GroupHead({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div className="relative px-6 pt-6 pb-4 before:absolute before:right-6 before:bottom-0 before:left-6 before:h-px before:bg-border min-[761px]:px-8 min-[761px]:pt-8 min-[761px]:pb-5 min-[761px]:before:right-8 min-[761px]:before:left-8">
      <h2 className="text-base font-semibold tracking-[-0.012em] text-foreground">{title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  )
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="grid grid-cols-1 items-center gap-2.5 px-6 py-4 min-[761px]:grid-cols-[minmax(0,1fr)_auto] min-[761px]:gap-7 min-[761px]:px-8 min-[761px]:py-5">
      <div className="min-w-0">
        <strong className="block text-sm font-medium text-ink-2">{title}</strong>
        <span className="mt-[3px] block text-sm leading-relaxed text-muted-foreground">
          {description}
        </span>
      </div>
      <div className="flex min-w-0 items-center min-[761px]:min-w-[220px] min-[761px]:justify-end">
        {children}
      </div>
    </div>
  )
}

const previewTheme = {
  light: { frame: '#ffffff', border: '#e9ebef', side: '#f6f7f9', body: undefined, bar: '#e9ebef' },
  dark: { frame: '#131418', border: '#24262c', side: '#0a0b0d', body: undefined, bar: '#2a2d35' },
  system: { frame: '#f6f7f9', border: '#e9ebef', side: undefined, body: '#ffffff', bar: '#e9ebef' },
} as const

export default function Settings() {
  const { state, updateSettings, updateNotifications, replaceState, resetData, notify } = useApp()
  const { settings, accounts } = state
  const fileRef = useRef<HTMLInputElement>(null)
  const [resetOpen, setResetOpen] = useState(false)

  const preview = useMemo(() => {
    const date = formatDate(TODAY, settings.dateFormat)
    const amount = formatCurrency(
      fromUSD(3288.72, settings.primaryCurrency),
      settings.primaryCurrency,
      {
        locale: settings.numberLocale,
      },
    )
    return `${date} · ${amount}`
  }, [settings])

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'finance-data.json'
    anchor.click()
    URL.revokeObjectURL(url)
    notify('Data exported')
  }

  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as AppState
      if (
        !parsed ||
        !Array.isArray(parsed.transactions) ||
        !Array.isArray(parsed.accounts) ||
        !Array.isArray(parsed.categories) ||
        !Array.isArray(parsed.budgets) ||
        !Array.isArray(parsed.goals) ||
        !parsed.settings
      ) {
        throw new Error('Invalid file')
      }
      replaceState(parsed)
      notify('Data imported')
    } catch {
      notify('Could not import this file', 'error')
    }
  }

  const changePrimary = (currency: Currency) => {
    updateSettings({
      primaryCurrency: currency,
      secondaryCurrency:
        settings.secondaryCurrency === currency
          ? currency === 'USD'
            ? 'EUR'
            : 'USD'
          : settings.secondaryCurrency,
    })
  }

  return (
    <div className="settings-page mx-auto w-full max-w-[1500px] [animation:page-in_0.24s_ease_both] px-[18px] pt-[18px] pb-14 min-[761px]:px-[30px] min-[761px]:pt-5 min-[761px]:pb-[72px] min-[901px]:pt-[28px] min-[1281px]:px-9 min-[1281px]:pt-[30px] min-[1281px]:pb-20">
      <PageHeader
        title="Settings"
        subtitle="Currencies, appearance, formats, and data for this workspace."
        actions={
          <span className="inline-flex h-10 items-center gap-[7px] px-2.5 text-xs whitespace-nowrap text-muted-foreground max-[760px]:h-auto max-[760px]:p-0">
            <span className="h-[5px] w-[5px] rounded-full bg-muted" aria-hidden />
            Saved to this device
          </span>
        }
      />

      <div className="flex max-w-[1000px] flex-col gap-4 min-[761px]:gap-5">
        <Card className="rounded-[20px]">
          <GroupHead title="Profile" description="How you're addressed on the dashboard." />
          <SettingRow title="Your name" description="Used in the dashboard greeting.">
            <Input
              aria-label="Your name"
              value={settings.displayName}
              onChange={(event) => updateSettings({ displayName: event.target.value })}
              placeholder="Alex"
              maxLength={40}
              className={cn('max-[760px]:w-full min-[761px]:min-w-[220px]')}
            />
          </SettingRow>
        </Card>

        <Card className="rounded-[20px]">
          <GroupHead
            title="Currencies"
            description="Choose how aggregate amounts are displayed across the app."
          />
          <SettingRow title="Primary currency" description="Used for totals, budgets, and reports.">
            <Select
              aria-label="Primary currency"
              className={selectClass}
              value={settings.primaryCurrency}
              onChange={(event) => changePrimary(event.target.value as Currency)}
              options={[
                { value: 'USD', label: 'USD — US dollar' },
                { value: 'EUR', label: 'EUR — Euro' },
              ]}
            />
          </SettingRow>
          <SettingRow
            title="Secondary currency"
            description="Shown as a conversion beside balances."
          >
            <Select
              aria-label="Secondary currency"
              className={selectClass}
              value={settings.secondaryCurrency}
              onChange={(event) =>
                updateSettings({
                  secondaryCurrency: event.target.value as Currency,
                })
              }
              options={[
                {
                  value: 'USD',
                  label: 'USD — US dollar',
                  disabled: settings.primaryCurrency === 'USD',
                },
                {
                  value: 'EUR',
                  label: 'EUR — Euro',
                  disabled: settings.primaryCurrency === 'EUR',
                },
              ]}
            />
          </SettingRow>
          <SettingRow
            title="Indicative exchange rate"
            description="Used only for conversions in this prototype."
          >
            <div className="text-xs font-medium text-ink-2 tabular-nums">1 USD = 0.92 EUR</div>
          </SettingRow>
        </Card>

        <Card className="rounded-[20px]">
          <GroupHead
            title="Appearance"
            description="Changes apply immediately and are saved locally."
          />
          <div
            className="grid grid-cols-1 gap-3.5 px-6 pt-1 pb-6 min-[561px]:grid-cols-3 min-[761px]:px-8 min-[761px]:pb-7"
            role="group"
            aria-label="Theme"
          >
            {themeOptions.map((option) => {
              const Icon = option.icon
              const swatch = previewTheme[option.value]
              const isActive = settings.theme === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  className={cn(
                    'rounded-[14px] border border-border bg-card p-2.5 text-left transition-colors hover:border-[var(--line-strong)] max-[560px]:flex max-[560px]:items-center max-[560px]:gap-3',
                    isActive && 'border-[var(--ink)] shadow-[inset_0_0_0_1px_var(--ink)]',
                  )}
                  aria-pressed={isActive}
                  onClick={() => updateSettings({ theme: option.value })}
                >
                  <span
                    className="relative flex h-[66px] overflow-hidden rounded-[10px] border max-[560px]:h-12 max-[560px]:w-24 max-[560px]:flex-none"
                    style={{ background: swatch.frame, borderColor: swatch.border }}
                    aria-hidden
                  >
                    {swatch.side ? (
                      <span className="w-[27%] flex-none" style={{ background: swatch.side }} />
                    ) : null}
                    <span
                      className={cn(
                        'flex flex-1 flex-col gap-1 p-2',
                        option.value === 'system' && 'w-1/2 flex-none',
                      )}
                      style={{ background: swatch.body }}
                    >
                      <i
                        className="block h-[3px] w-[62%] rounded-[2px]"
                        style={{ background: swatch.bar }}
                      />
                      <i
                        className="block h-[3px] w-[88%] rounded-[2px]"
                        style={{ background: swatch.bar }}
                      />
                      <i
                        className="block h-[3px] w-[74%] rounded-[2px]"
                        style={{ background: swatch.bar }}
                      />
                    </span>
                    {option.value === 'system' ? (
                      <span className="absolute inset-y-0 right-0 w-1/2 bg-[#131418]" />
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'mt-[9px] flex items-center gap-1.5 text-xs font-medium text-muted-foreground max-[560px]:mt-0',
                      isActive && 'text-foreground',
                    )}
                  >
                    <Icon size={14} strokeWidth={1.8} aria-hidden />
                    {option.label}
                  </span>
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="rounded-[20px]">
          <GroupHead
            title="Formats"
            description="Set how dates and numbers are written throughout the dashboard."
          />
          <SettingRow title="Date format" description="Used in tables, budgets, and goals.">
            <Select
              aria-label="Date format"
              className={selectClass}
              value={settings.dateFormat}
              onChange={(event) =>
                updateSettings({
                  dateFormat: event.target.value as DateFormat,
                })
              }
              options={[
                { value: 'd MMM yyyy', label: '13 Dec 2026' },
                { value: 'dd/MM/yyyy', label: '13/12/2026' },
                { value: 'yyyy-MM-dd', label: '2026-12-13' },
              ]}
            />
          </SettingRow>
          <SettingRow title="Number format" description="Separators for amounts and lists.">
            <Select
              aria-label="Number format"
              className={selectClass}
              value={settings.numberLocale}
              onChange={(event) =>
                updateSettings({
                  numberLocale: event.target.value as NumberLocale,
                })
              }
              options={[
                { value: 'en-US', label: '1,234.56 — English (US)' },
                { value: 'de-DE', label: '1.234,56 — German' },
                { value: 'fr-FR', label: '1 234,56 — French' },
              ]}
            />
          </SettingRow>
          <div className="mx-6 mt-4 mb-6 flex items-center gap-3.5 rounded-[12px] border border-border bg-muted px-4 py-3.5 min-[761px]:mx-8 min-[761px]:mb-6">
            <span className={microClass}>Live preview</span>
            <strong className="text-[12px] font-medium text-ink-2 tabular-nums">{preview}</strong>
          </div>
        </Card>

        <Card className="rounded-[20px]">
          <GroupHead
            title="Preferences"
            description="Small defaults that shape the everyday workspace."
          />
          <SettingRow title="Default account" description="Preselected when adding a transaction.">
            <Select
              aria-label="Default account"
              className={selectClass}
              value={settings.defaultAccountId}
              onChange={(event) => updateSettings({ defaultAccountId: event.target.value })}
              options={accounts.map((account) => ({
                value: account.id,
                label: `${account.name} · ${account.currency}`,
              }))}
            />
          </SettingRow>
          <SettingRow title="Start page" description="Where the dashboard opens on a new visit.">
            <Select
              aria-label="Start page"
              className={selectClass}
              value={settings.startPage}
              onChange={(event) =>
                updateSettings({
                  startPage: event.target.value as 'dashboard' | 'transactions',
                })
              }
              options={[
                { value: 'dashboard', label: 'Dashboard' },
                { value: 'transactions', label: 'Transactions' },
              ]}
            />
          </SettingRow>
          <SettingRow title="Week starts on" description="Used by the spending calendar.">
            <Segmented
              options={[
                { value: 'monday' as const, label: 'Monday' },
                { value: 'sunday' as const, label: 'Sunday' },
              ]}
              value={settings.weekStartsOn}
              onChange={(value) => updateSettings({ weekStartsOn: value })}
              ariaLabel="Week starts on"
              className="h-[38px]"
            />
          </SettingRow>
        </Card>

        <Card className="rounded-[20px]">
          <GroupHead
            title="Notifications"
            description="Quiet prompts about budgets and account activity."
          />
          <SettingRow title="Budget alerts" description="When a category reaches 85% of its limit.">
            <Switch
              checked={settings.notifications.budgetAlerts}
              onChange={(checked) => updateNotifications({ budgetAlerts: checked })}
              label="Budget alerts"
            />
          </SettingRow>
          <SettingRow title="Weekly summary" description="A short recap of income and spending.">
            <Switch
              checked={settings.notifications.weeklySummary}
              onChange={(checked) => updateNotifications({ weeklySummary: checked })}
              label="Weekly summary"
            />
          </SettingRow>
          <SettingRow title="Large transactions" description="For any movement above $500.">
            <Switch
              checked={settings.notifications.largeTransactions}
              onChange={(checked) => updateNotifications({ largeTransactions: checked })}
              label="Large transaction alerts"
            />
          </SettingRow>
        </Card>

        <Card className="rounded-[20px]">
          <GroupHead
            title="Data"
            description="This prototype stores everything in your browser. Export a copy before clearing site data."
          />
          <SettingRow
            title="Export workspace"
            description="Download accounts, transactions, budgets, and settings."
          >
            <Button variant="outline" className={actionButtonClass} onClick={exportData}>
              <Download />
              Export JSON
            </Button>
          </SettingRow>
          <SettingRow
            title="Import workspace"
            description="Restore a previously exported JSON file."
          >
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={importData}
            />
            <Button
              variant="outline"
              className={actionButtonClass}
              onClick={() => fileRef.current?.click()}
            >
              <Upload />
              Import JSON
            </Button>
          </SettingRow>
          <SettingRow
            title="Reset demo data"
            description="Restore the sample accounts and transactions."
          >
            <Button
              variant="ghost"
              className={actionButtonClass}
              onClick={() => setResetOpen(true)}
            >
              <RefreshCcw />
              Reset data
            </Button>
          </SettingRow>
          <div className="mx-6 flex items-center gap-[7px] px-0 pt-3.5 pb-[18px] text-[12px] text-muted-foreground min-[761px]:mx-8">
            <Database size={14} strokeWidth={1.7} aria-hidden />
            <span>
              Local only · {state.transactions.length} transactions · {state.accounts.length}{' '}
              accounts
            </span>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetData()
          notify('Demo data restored')
        }}
        title="Reset all demo data?"
        description="Your edits will be replaced by the original sample workspace. Export a copy first if you want to keep them."
        confirmLabel="Reset data"
      />
    </div>
  )
}
