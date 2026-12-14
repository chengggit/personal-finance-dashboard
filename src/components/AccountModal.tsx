import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../store'
import type { Account, AccountKind } from '../types'
import { Button, Field, Input, Modal, Select } from '@/components/ui'

const KIND_COLORS: Record<AccountKind, string> = {
  Cash: '#8F97A3',
  Checking: '#3A404A',
  Savings: '#5F6772',
  Investment: '#767F8B',
  Crypto: '#A5ADB8',
}

export function AccountModal({
  open,
  onClose,
  account,
}: {
  open: boolean
  onClose: () => void
  account: Account | null
}) {
  const { addAccount, updateAccount, notify } = useApp()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<AccountKind>('Checking')
  const [balance, setBalance] = useState('')
  const [last4, setLast4] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (account) {
      setName(account.name)
      setKind(account.kind)
      setBalance(String(account.balance))
      setLast4(account.last4 ?? '')
    } else {
      setName('')
      setKind('Checking')
      setBalance('')
      setLast4('')
    }
  }, [open, account])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('Give the account a name.')
      return
    }
    const balanceValue = Number(balance)
    if (!Number.isFinite(balanceValue)) {
      setError('Enter a valid balance.')
      return
    }
    const payload = {
      name: name.trim(),
      kind,
      balance: balanceValue,
      last4: last4.trim() || undefined,
      color: KIND_COLORS[kind],
    }
    if (account) {
      updateAccount(account.id, payload)
      notify('Account updated')
    } else {
      addAccount(payload)
      notify('Account added')
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={account ? 'Edit account' : 'Add account'}
      description={
        account
          ? 'Update the account name, type, or current balance.'
          : 'Add a place where your money is held.'
      }
      footer={
        <>
          <Button variant="ghost" className="h-10 px-4 text-[12px] font-medium" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="account-form" className="h-10 px-4 text-[12px] font-medium">
            {account ? 'Save changes' : 'Add account'}
          </Button>
        </>
      }
    >
      <form id="account-form" className="flex flex-col gap-[18px]" onSubmit={submit}>
        <Field label="Account name" htmlFor="account-name" error={error}>
          <Input
            id="account-name"
            data-autofocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. PayPal"
            aria-invalid={Boolean(error)}
          />
        </Field>
        <Field label="Account type" htmlFor="account-kind">
          <Select
            id="account-kind"
            value={kind}
            onChange={(event) => setKind(event.target.value as AccountKind)}
            options={[
              { value: 'Cash', label: 'Cash' },
              { value: 'Checking', label: 'Checking' },
              { value: 'Savings', label: 'Savings' },
              { value: 'Investment', label: 'Investment' },
              { value: 'Crypto', label: 'Crypto' },
            ]}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 min-[761px]:grid-cols-2">
          <Field label={`${account ? 'Current' : 'Opening'} balance`} htmlFor="account-balance">
            <Input
              id="account-balance"
              type="number"
              inputMode="decimal"
              step="0.01"
              value={balance}
              onChange={(event) => setBalance(event.target.value)}
              placeholder="0.00"
            />
          </Field>
          <Field
            label="Last 4 digits (optional)"
            htmlFor="account-last4"
            hint="Used only for display."
          >
            <Input
              id="account-last4"
              value={last4}
              onChange={(event) => setLast4(event.target.value)}
              maxLength={8}
              placeholder="4821"
            />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
