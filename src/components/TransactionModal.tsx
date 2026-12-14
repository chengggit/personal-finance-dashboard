import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react'
import { useApp } from '../store'
import { useUI } from '../ui'
import type { Currency, TxType } from '../types'
import { FX_EUR, TODAY, formatCurrency } from '../lib/format'
import {
  Button,
  DatePicker,
  Field,
  Input,
  Modal,
  Segmented,
  Select,
  Textarea,
} from '@/components/ui'
import { cn } from '@/lib/utils'

const typeOptions = [
  { value: 'expense' as const, label: 'Expense', icon: ArrowUpRight },
  { value: 'income' as const, label: 'Income', icon: ArrowDownLeft },
  { value: 'transfer' as const, label: 'Transfer', icon: ArrowLeftRight },
]

export function TransactionModal() {
  const {
    state: { accounts, categories, settings },
    addTransaction,
    updateTransaction,
    notify,
  } = useApp()
  const { transactionModal, closeTransaction } = useUI()
  const { open, transaction, type: initialType } = transactionModal

  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('USD')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [date, setDate] = useState(TODAY)
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (transaction) {
      setType(transaction.type)
      setAmount(String(transaction.amount))
      setCurrency(transaction.currency)
      setDescription(transaction.description)
      setCategoryId(transaction.categoryId)
      setAccountId(transaction.accountId)
      setToAccountId(transaction.toAccountId ?? '')
      setDate(transaction.date)
      setNote(transaction.note ?? '')
      return
    }

    const defaultAccount =
      accounts.find((account) => account.id === settings.defaultAccountId) ??
      accounts.find((account) => account.currency === 'USD') ??
      accounts[0]
    const initialSource =
      accounts.find((account) => account.id === defaultAccount?.id) ?? accounts[0]
    setType(initialType)
    setAmount('')
    setCategoryId(initialType === 'transfer' ? '' : defaultCategoryId(initialType))
    setAccountId(initialSource?.id ?? '')
    setCurrency(initialSource?.currency ?? 'USD')
    setToAccountId(
      initialType === 'transfer'
        ? (accounts.find((account) => account.id !== initialSource?.id)?.id ?? '')
        : '',
    )
    setDescription('')
    setDate(TODAY)
    setNote('')
  }, [open, transaction, initialType, accounts, categories, settings.defaultAccountId])

  const defaultCategoryId = (next: 'expense' | 'income') =>
    categories.find(
      (category) => category.id === (next === 'expense' ? 'cat-other-expense' : 'cat-other-income'),
    )?.id ??
    categories.find((category) => category.type === next)?.id ??
    ''

  const sourceAccount = accounts.find((account) => account.id === accountId)
  const targetAccount = accounts.find((account) => account.id === toAccountId)
  const categoryOptions = useMemo(
    () =>
      categories
        .filter((category) => category.type === type)
        .map((category) => ({ value: category.id, label: category.name })),
    [categories, type],
  )
  const currencyAccounts = accounts.filter((account) => account.currency === currency)
  const amountNumber = Number(amount)
  const conversion =
    amountNumber > 0
      ? formatCurrency(
          currency === 'USD' ? amountNumber * FX_EUR : amountNumber / FX_EUR,
          currency === 'USD' ? 'EUR' : 'USD',
          { locale: settings.numberLocale, decimals: false },
        )
      : null

  const transferPreview =
    type === 'transfer' &&
    amountNumber > 0 &&
    sourceAccount &&
    targetAccount &&
    sourceAccount.currency !== targetAccount.currency
      ? `≈ ${formatCurrency(
          sourceAccount.currency === 'USD' ? amountNumber * FX_EUR : amountNumber / FX_EUR,
          targetAccount.currency,
          { locale: settings.numberLocale, decimals: false },
        )} into ${targetAccount.name}`
      : null

  const changeType = (next: TxType) => {
    setType(next)
    setErrors({})
    if (next === 'transfer') {
      const source = accounts.find((account) => account.id === accountId) ?? accounts[0]
      const target = accounts.find((account) => account.id !== source?.id) ?? accounts[0]
      setAccountId(source?.id ?? '')
      setToAccountId(target?.id ?? '')
      setCurrency(source?.currency ?? 'USD')
      setCategoryId('')
      return
    }
    setCategoryId(defaultCategoryId(next))
    if (!accounts.some((account) => account.id === accountId)) {
      const fallback = accounts.find((account) => account.currency === currency) ?? accounts[0]
      setAccountId(fallback?.id ?? '')
      setCurrency(fallback?.currency ?? 'USD')
    }
  }

  const changeCurrency = (next: Currency) => {
    setCurrency(next)
    const nextAccount = accounts.find((account) => account.currency === next)
    if (nextAccount) setAccountId(nextAccount.id)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!amount || Number.isNaN(amountNumber) || amountNumber <= 0) {
      nextErrors.amount = 'Enter an amount greater than zero.'
    }
    if (type !== 'transfer' && !description.trim()) {
      nextErrors.description = 'Add a short description.'
    }
    if (!accountId) nextErrors.account = 'Choose an account.'
    if (type !== 'transfer' && !categoryId) {
      nextErrors.category = 'Choose a category.'
    }
    if (!date) nextErrors.date = 'Choose a date.'
    if (type === 'transfer') {
      if (!toAccountId) {
        nextErrors.toAccount = 'Choose a destination account.'
      } else if (toAccountId === accountId) {
        nextErrors.toAccount = 'Choose a different account.'
      }
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    const fallbackDescription =
      type === 'transfer' ? `Transfer to ${targetAccount?.name ?? 'account'}` : description.trim()
    const draft = {
      type,
      amount: Number(amountNumber.toFixed(2)),
      currency,
      description: description.trim() || fallbackDescription,
      categoryId: type === 'transfer' ? 'transfer' : categoryId,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      date,
      note: note.trim() || undefined,
    }

    if (transaction) {
      updateTransaction(transaction.id, draft)
      notify('Transaction updated')
    } else {
      addTransaction(draft)
      notify('Transaction added')
    }
    closeTransaction()
  }

  const title = transaction ? 'Edit transaction' : 'Add transaction'
  const descriptionText =
    type === 'transfer'
      ? 'Move money between two accounts.'
      : transaction
        ? 'Update the amount, category, or account.'
        : 'Record money moving in or out of an account.'

  return (
    <Modal
      open={open}
      onClose={closeTransaction}
      title={title}
      description={descriptionText}
      size="lg"
      footer={
        <>
          <Button
            variant="ghost"
            className="h-10 px-4 text-[12px] font-medium"
            onClick={closeTransaction}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="transaction-form"
            className="h-10 px-4 text-[12px] font-medium"
          >
            {transaction ? 'Save changes' : 'Add transaction'}
          </Button>
        </>
      }
    >
      <form id="transaction-form" className="flex flex-col gap-[18px]" onSubmit={submit}>
        <Segmented
          options={typeOptions}
          value={type}
          onChange={changeType}
          ariaLabel="Transaction type"
          full
        />

        <Field
          label="Amount"
          htmlFor="tx-amount"
          error={errors.amount}
          hint={
            type === 'transfer'
              ? (transferPreview ?? 'Uses the source account currency.')
              : conversion
                ? `Approximately ${conversion}`
                : 'Amount in the selected currency.'
          }
        >
          <div className="flex h-[54px] items-center overflow-hidden rounded-[14px] border border-[var(--line-strong)] bg-[var(--surface)] transition-[border-color,box-shadow] focus-within:border-foreground focus-within:shadow-[0_0_0_3px_var(--surface-3)]">
            <span className="pl-3.5 font-sans text-[16px] font-medium text-muted-foreground">
              {currency === 'USD' ? '$' : '€'}
            </span>
            <input
              id="tx-amount"
              data-autofocus
              type="number"
              inputMode="decimal"
              min="0"
              step={currency === 'USD' ? '0.01' : '1'}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              className="h-full min-w-0 flex-1 [appearance:textfield] bg-transparent px-2 text-2xl font-medium tracking-[-0.01em] text-foreground outline-none placeholder:text-faint [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              aria-invalid={Boolean(errors.amount)}
            />
            {type !== 'transfer' ? (
              <div
                className="mr-1.5 flex gap-0.5 rounded-[9px] bg-muted p-[3px]"
                role="group"
                aria-label="Currency"
              >
                <button
                  type="button"
                  className={cn(
                    'h-[30px] rounded-[7px] px-2.5 font-sans text-[12px] font-medium text-muted-foreground transition-colors',
                    currency === 'USD' && 'bg-primary text-primary-foreground',
                  )}
                  aria-pressed={currency === 'USD'}
                  onClick={() => changeCurrency('USD')}
                >
                  USD
                </button>
                <button
                  type="button"
                  className={cn(
                    'h-[30px] rounded-[7px] px-2.5 font-sans text-[12px] font-medium text-muted-foreground transition-colors',
                    currency === 'EUR' && 'bg-primary text-primary-foreground',
                  )}
                  aria-pressed={currency === 'EUR'}
                  onClick={() => changeCurrency('EUR')}
                >
                  EUR
                </button>
              </div>
            ) : (
              <span className="pr-3 font-sans text-[12px] font-medium text-muted-foreground">
                {currency}
              </span>
            )}
          </div>
        </Field>

        <Field
          label={type === 'transfer' ? 'Description (optional)' : 'Description'}
          htmlFor="tx-description"
          error={errors.description}
        >
          <Input
            id="tx-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={
              type === 'transfer' ? 'Monthly allocation' : 'e.g. Groceries at Whole Foods'
            }
            aria-invalid={Boolean(errors.description)}
          />
        </Field>

        {type === 'transfer' ? (
          <div className="grid grid-cols-1 gap-4 min-[761px]:grid-cols-2">
            <Field label="From account" htmlFor="tx-from" error={errors.account}>
              <Select
                id="tx-from"
                value={accountId}
                onChange={(event) => {
                  const next = accounts.find((account) => account.id === event.target.value)
                  setAccountId(event.target.value)
                  setCurrency(next?.currency ?? currency)
                  if (event.target.value === toAccountId) {
                    setToAccountId(
                      accounts.find((account) => account.id !== event.target.value)?.id ?? '',
                    )
                  }
                }}
                options={accounts.map((account) => ({
                  value: account.id,
                  label: `${account.name} · ${account.currency}`,
                }))}
              />
            </Field>
            <Field label="To account" htmlFor="tx-to" error={errors.toAccount}>
              <Select
                id="tx-to"
                value={toAccountId}
                onChange={(event) => setToAccountId(event.target.value)}
                options={accounts.map((account) => ({
                  value: account.id,
                  label: `${account.name} · ${account.currency}`,
                  disabled: account.id === accountId,
                }))}
              />
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[761px]:grid-cols-2">
            <Field label="Category" htmlFor="tx-category" error={errors.category}>
              <Select
                id="tx-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                options={categoryOptions}
              />
            </Field>
            <Field label="Account" htmlFor="tx-account" error={errors.account}>
              <Select
                id="tx-account"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                options={currencyAccounts.map((account) => ({
                  value: account.id,
                  label: account.name,
                }))}
              />
            </Field>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 min-[761px]:grid-cols-2">
          <Field label="Date" htmlFor="tx-date" error={errors.date}>
            <DatePicker id="tx-date" value={date} onChange={setDate} aria-label="Date" />
          </Field>
          <Field label="Note (optional)" htmlFor="tx-note">
            <Textarea
              id="tx-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={1}
              placeholder="Add a detail for later"
            />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
