import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bitcoin,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Button, Card, ConfirmDialog } from '@/components/ui'

import { ActionMenu } from '../components/ActionMenu'
import { AccountModal } from '../components/AccountModal'
import { useApp } from '../store'
import { useUI } from '../ui'
import { useFormat } from '../lib/useFormat'
import { accountsTotalUSD } from '../lib/calc'
import { fromUSD, toUSD, formatCurrency, monthOf, CURRENT_MONTH } from '../lib/format'
import type { Account, AccountKind } from '../types'

const iconByKind: Record<AccountKind, typeof Wallet> = {
  Cash: Wallet,
  Checking: Landmark,
  Savings: PiggyBank,
  Investment: TrendingUp,
  Crypto: Bitcoin,
}

const microClass = 'font-sans text-xs font-medium tracking-[0.01em] text-muted-foreground'
const linkClass =
  'inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap text-muted-foreground no-underline transition-colors hover:text-foreground'

export default function Accounts() {
  const {
    state: { accounts, transactions, settings },
    deleteAccount,
    notify,
  } = useApp()
  const { openTransaction } = useUI()
  const fmt = useFormat()
  const [editor, setEditor] = useState<{
    open: boolean
    account: Account | null
  }>({ open: false, account: null })
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null)

  const totalUSD = accountsTotalUSD(accounts)
  const secondaryTotal = formatCurrency(
    fromUSD(totalUSD, settings.secondaryCurrency),
    settings.secondaryCurrency,
    { locale: settings.numberLocale },
  )
  const monthCounts = useMemo(
    () =>
      new Map(
        accounts.map((account) => [
          account.id,
          transactions.filter(
            (transaction) =>
              monthOf(transaction.date) === CURRENT_MONTH &&
              (transaction.accountId === account.id || transaction.toAccountId === account.id),
          ).length,
        ]),
      ),
    [accounts, transactions],
  )

  return (
    <div className="accounts-page mx-auto w-full max-w-[1500px] [animation:page-in_0.24s_ease_both] px-[18px] pt-[18px] pb-14 min-[761px]:px-[30px] min-[761px]:pt-5 min-[761px]:pb-[72px] min-[901px]:pt-[28px] min-[1281px]:px-9 min-[1281px]:pt-[30px] min-[1281px]:pb-20">
      <PageHeader
        title="Accounts"
        subtitle="Your cash, bank, and investment balances."
        actions={
          <>
            <Button
              variant="outline"
              className="h-10 px-4 text-[12px] font-medium max-[760px]:flex-1"
              onClick={() => openTransaction(undefined, 'transfer')}
            >
              <ArrowLeftRight />
              Transfer
            </Button>
            <Button
              className="h-10 px-4 text-[12px] font-medium max-[760px]:flex-1"
              onClick={() => setEditor({ open: true, account: null })}
            >
              <Plus />
              Add account
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-[18px] min-[761px]:gap-6">
        <Card className="grid grid-cols-1 items-center gap-6 rounded-[20px] p-6 min-[761px]:p-8 min-[1181px]:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] min-[1181px]:gap-9">
          <div className="min-w-0">
            <span className={microClass}>Net balance</span>
            <p className="mt-2 font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.018em] text-foreground tabular-nums min-[761px]:text-[32px]">
              {fmt.money(totalUSD)}
            </p>
            <p className="mt-[5px] text-xs text-muted-foreground tabular-nums">
              ≈ {secondaryTotal} · {accounts.length} accounts
            </p>
          </div>
          <div className="min-w-0">
            <div
              className="flex h-2.5 w-full gap-[3px] overflow-hidden rounded-full [&>span:first-child]:rounded-l-full [&>span:last-child]:rounded-r-full"
              aria-hidden
            >
              {accounts.map((account) => {
                const share =
                  totalUSD > 0 ? (toUSD(account.balance, account.currency) / totalUSD) * 100 : 0
                return (
                  <span
                    key={account.id}
                    className="h-full"
                    style={{
                      width: `${share}%`,
                      background: account.color,
                    }}
                  />
                )
              })}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-x-5 gap-y-2 min-[561px]:grid-cols-2">
              {accounts.map((account) => {
                const share =
                  totalUSD > 0 ? (toUSD(account.balance, account.currency) / totalUSD) * 100 : 0
                return (
                  <span
                    key={account.id}
                    className="flex min-w-0 items-center gap-[7px] text-[12px] text-muted-foreground"
                  >
                    <i
                      className="h-[7px] w-[7px] flex-none rounded-full"
                      style={{ background: account.color }}
                    />
                    <span className="flex-1 truncate">{account.name}</span>
                    <strong className="text-[12px] font-medium text-muted-foreground tabular-nums">
                      {Math.round(share)}%
                    </strong>
                  </span>
                )
              })}
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-5 min-[761px]:grid-cols-2">
          {accounts.map((account) => {
            const Icon = iconByKind[account.kind]
            const nativeValue = fmt.native(account.balance, account.currency)
            const converted =
              account.currency === fmt.primary
                ? null
                : fmt.money(toUSD(account.balance, account.currency))
            return (
              <Card
                className="min-w-0 rounded-[20px] p-[22px] px-6 pb-6 transition-colors hover:border-[var(--line-strong)] min-[761px]:px-8 min-[761px]:pt-7 min-[761px]:pb-[30px]"
                key={account.id}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="grid h-[42px] w-[42px] flex-none place-items-center rounded-[13px]"
                    style={{
                      color: account.color,
                      background: `color-mix(in srgb, ${account.color} 13%, var(--surface))`,
                    }}
                  >
                    <Icon size={19} strokeWidth={1.6} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm leading-[1.3] font-medium tracking-[-0.01em] text-foreground">
                      {account.name}
                    </h2>
                    <span className="mt-0.5 block text-[12px] text-muted-foreground">
                      {account.kind} · {account.currency}
                    </span>
                  </div>
                  <ActionMenu
                    label={`Options for ${account.name}`}
                    items={[
                      {
                        label: 'Edit account',
                        icon: Pencil,
                        onSelect: () => setEditor({ open: true, account }),
                      },
                      ...(accounts.length > 1
                        ? [
                            {
                              label: 'Delete account',
                              icon: Trash2,
                              danger: true,
                              onSelect: () => setDeleteTarget(account),
                            },
                          ]
                        : []),
                    ]}
                  />
                </div>
                <p className="mt-5 font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.018em] text-foreground tabular-nums">
                  {nativeValue}
                </p>
                <div className="mt-1.5 mb-4 flex items-center justify-between gap-2.5 text-[12px] text-muted-foreground">
                  <span className="tabular-nums">
                    {account.last4
                      ? account.kind === 'Crypto'
                        ? `${account.last4} wallet`
                        : `•••• ${account.last4}`
                      : 'No account number'}
                  </span>
                  {converted ? (
                    <span className="tabular-nums">≈ {converted}</span>
                  ) : (
                    <span>Primary account currency</span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3.5 border-t border-border pt-3.5 text-[12px] text-muted-foreground">
                  <span>
                    {monthCounts.get(account.id) ?? 0}{' '}
                    {(monthCounts.get(account.id) ?? 0) === 1 ? 'movement' : 'movements'} this month
                  </span>
                  <Link className={linkClass} to={`/transactions?account=${account.id}`}>
                    View activity <ArrowUpRight size={13} strokeWidth={1.8} />
                  </Link>
                </div>
              </Card>
            )
          })}

          <button
            type="button"
            className="col-span-full flex min-h-16 items-center gap-3.5 rounded-[18px] border border-dashed border-[var(--line-strong)] bg-card px-5 py-3.5 text-left transition-colors hover:border-foreground min-[761px]:min-h-[68px]"
            onClick={() => setEditor({ open: true, account: null })}
          >
            <span className="grid h-9 w-9 flex-none place-items-center rounded-[11px] bg-muted text-foreground">
              <Plus size={17} strokeWidth={1.8} aria-hidden />
            </span>
            <span className="flex flex-col gap-px">
              <strong className="text-[12px] font-medium text-ink-2">Add an account</strong>
              <span className="text-[12px] leading-[1.45] text-muted-foreground">
                Cash, bank, investment, or crypto.
              </span>
            </span>
          </button>
        </div>
      </div>

      <AccountModal
        open={editor.open}
        onClose={() => setEditor({ open: false, account: null })}
        account={editor.account}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteAccount(deleteTarget.id)
          notify('Account deleted')
        }}
        title="Delete this account?"
        description={
          deleteTarget
            ? `“${deleteTarget.name}” will be removed. Any linked transactions move to another account of the same currency.`
            : ''
        }
        confirmLabel="Delete account"
      />
    </div>
  )
}
