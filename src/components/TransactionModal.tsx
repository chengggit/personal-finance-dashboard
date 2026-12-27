import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Image as ImageIcon,
  ListChecks,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useApp } from '../store'
import { useUI } from '../ui'
import type { ReceiptItem, Transaction, TxType } from '../types'
import { TODAY, currencySymbol } from '../lib/format'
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

const typeOptions = [
  { value: 'expense' as const, label: 'Expense', icon: ArrowUpRight },
  { value: 'income' as const, label: 'Income', icon: ArrowDownLeft },
  { value: 'transfer' as const, label: 'Transfer', icon: ArrowLeftRight },
]

type ReceiptMode = 'none' | 'image' | 'items'

const receiptModeOptions = [
  { value: 'none' as const, label: 'None' },
  { value: 'image' as const, label: 'Photo', icon: ImageIcon },
  { value: 'items' as const, label: 'Items', icon: ListChecks },
]

interface ReceiptItemRow {
  id: number
  name: string
  amount: string
}

const MAX_RECEIPT_IMAGE_BYTES = 8 * 1024 * 1024
const RECEIPT_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('That image could not be read.'))
    image.src = url
  })
}

/**
 * Shrinks a receipt photo to a sensible long edge and encodes it as JPEG so
 * the workspace JSON and SQLite rows stay small.
 */
async function readReceiptImage(file: File) {
  if (!RECEIPT_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Choose a PNG, JPG, WebP or GIF image.')
  }
  if (file.size > MAX_RECEIPT_IMAGE_BYTES) {
    throw new Error('That image is larger than 8 MB.')
  }
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error('That image could not be read.')
    }
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('That image could not be processed.')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function TransactionModal() {
  const {
    state: { accounts, categories, settings, currencies },
    addTransaction,
    updateTransaction,
    notify,
  } = useApp()
  const { transactionModal, closeTransaction } = useUI()
  const { open, transaction, type: initialType } = transactionModal

  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [date, setDate] = useState(TODAY)
  const [note, setNote] = useState('')
  const [receiptMode, setReceiptMode] = useState<ReceiptMode>('none')
  const [receiptImage, setReceiptImage] = useState('')
  const [receiptItems, setReceiptItems] = useState<ReceiptItemRow[]>([])
  const [receiptBusy, setReceiptBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const receiptItemSeq = useRef(0)
  const receiptFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setErrors({})
    setReceiptBusy(false)
    receiptItemSeq.current = 0
    if (transaction) {
      setType(transaction.type)
      setAmount(String(transaction.amount))
      setDescription(transaction.description)
      setCategoryId(transaction.categoryId)
      setAccountId(transaction.accountId)
      setToAccountId(transaction.toAccountId ?? '')
      setDate(transaction.date)
      setNote(transaction.note ?? '')
      const receipt = transaction.receipt
      const rows =
        receipt?.items?.map((item) => ({
          id: receiptItemSeq.current++,
          name: item.name,
          amount: item.amount !== undefined ? item.amount.toFixed(2) : '',
        })) ?? []
      setReceiptImage(receipt?.image ?? '')
      setReceiptItems(rows)
      setReceiptMode(receipt?.image ? 'image' : rows.length ? 'items' : 'none')
      return
    }

    const defaultAccount =
      accounts.find((account) => account.id === settings.defaultAccountId) ?? accounts[0]
    const initialSource =
      accounts.find((account) => account.id === defaultAccount?.id) ?? accounts[0]
    setType(initialType)
    setAmount('')
    setCategoryId(initialType === 'transfer' ? '' : defaultCategoryId(initialType))
    setAccountId(initialSource?.id ?? '')
    setToAccountId(
      initialType === 'transfer'
        ? (accounts.find((account) => account.id !== initialSource?.id)?.id ?? '')
        : '',
    )
    setDescription('')
    setDate(TODAY)
    setNote('')
    setReceiptMode('none')
    setReceiptImage('')
    setReceiptItems([])
  }, [open, transaction, initialType, accounts, categories, settings.defaultAccountId])

  const defaultCategoryId = (next: 'expense' | 'income') =>
    categories.find(
      (category) => category.id === (next === 'expense' ? 'cat-other-expense' : 'cat-other-income'),
    )?.id ??
    categories.find((category) => category.type === next)?.id ??
    ''

  const targetAccount = accounts.find((account) => account.id === toAccountId)
  const categoryOptions = useMemo(
    () =>
      categories
        .filter((category) => category.type === type)
        .map((category) => ({ value: category.id, label: category.name })),
    [categories, type],
  )
  const symbol = currencySymbol(settings.currency, currencies)
  const amountNumber = Number(amount)

  const changeType = (next: TxType) => {
    setType(next)
    setErrors({})
    if (next === 'transfer') {
      const source = accounts.find((account) => account.id === accountId) ?? accounts[0]
      const target = accounts.find((account) => account.id !== source?.id) ?? accounts[0]
      setAccountId(source?.id ?? '')
      setToAccountId(target?.id ?? '')
      setCategoryId('')
      return
    }
    setCategoryId(defaultCategoryId(next))
    if (!accounts.some((account) => account.id === accountId)) {
      setAccountId(accounts[0]?.id ?? '')
    }
  }

  const clearReceiptError = () => {
    setErrors((current) => {
      if (!current.receipt) return current
      const next = { ...current }
      delete next.receipt
      return next
    })
  }

  const changeReceiptMode = (next: ReceiptMode) => {
    setReceiptMode(next)
    clearReceiptError()
    if (next === 'items' && receiptItems.length === 0) {
      setReceiptItems([{ id: receiptItemSeq.current++, name: '', amount: '' }])
    }
  }

  const onReceiptFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setReceiptBusy(true)
    try {
      const dataUrl = await readReceiptImage(file)
      setReceiptImage(dataUrl)
      setReceiptMode('image')
      clearReceiptError()
    } catch (error) {
      setErrors((current) => ({
        ...current,
        receipt: error instanceof Error ? error.message : 'That image could not be read.',
      }))
    } finally {
      setReceiptBusy(false)
    }
  }

  const updateReceiptItem = (id: number, patch: Partial<Omit<ReceiptItemRow, 'id'>>) => {
    setReceiptItems((items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
    clearReceiptError()
  }

  const addReceiptItem = () => {
    setReceiptItems((items) => [...items, { id: receiptItemSeq.current++, name: '', amount: '' }])
  }

  const removeReceiptItem = (id: number) => {
    setReceiptItems((items) => items.filter((item) => item.id !== id))
    clearReceiptError()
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

    let receipt: Transaction['receipt']
    if (receiptMode === 'image' && receiptImage) {
      receipt = { image: receiptImage }
    } else if (receiptMode === 'items') {
      const items: ReceiptItem[] = []
      for (const row of receiptItems) {
        const name = row.name.trim()
        const rawAmount = row.amount.trim()
        if (!name && !rawAmount) continue
        if (!name) {
          nextErrors.receipt = 'Give each receipt item a name.'
          break
        }
        if (rawAmount) {
          const price = Number(rawAmount)
          if (!Number.isFinite(price) || price < 0) {
            nextErrors.receipt = 'Enter a valid price for each receipt item.'
            break
          }
          items.push({ name, amount: Number(price.toFixed(2)) })
        } else {
          items.push({ name })
        }
      }
      if (!nextErrors.receipt && items.length) receipt = { items }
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
      description: description.trim() || fallbackDescription,
      categoryId: type === 'transfer' ? 'transfer' : categoryId,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      date,
      note: note.trim() || undefined,
      receipt,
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
              ? 'Moves money between two accounts.'
              : `Amount in ${settings.currency}.`
          }
        >
          <div className="flex h-[54px] items-center overflow-hidden rounded-[14px] border border-[var(--line-strong)] bg-[var(--surface)] transition-[border-color,box-shadow] focus-within:border-foreground focus-within:shadow-[0_0_0_3px_var(--surface-3)]">
            <span className="pl-3.5 font-sans text-[16px] font-medium text-muted-foreground">
              {symbol}
            </span>
            <input
              id="tx-amount"
              data-autofocus
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              className="h-full min-w-0 flex-1 [appearance:textfield] bg-transparent px-2 text-2xl font-medium tracking-[-0.01em] text-foreground outline-none placeholder:text-faint [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              aria-invalid={Boolean(errors.amount)}
            />
            <span className="pr-3 font-sans text-[12px] font-medium text-muted-foreground">
              {settings.currency}
            </span>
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
                  setAccountId(event.target.value)
                  if (event.target.value === toAccountId) {
                    setToAccountId(
                      accounts.find((account) => account.id !== event.target.value)?.id ?? '',
                    )
                  }
                }}
                options={accounts.map((account) => ({
                  value: account.id,
                  label: account.name,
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
                  label: account.name,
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
                options={accounts.map((account) => ({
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

        <div role="group" aria-labelledby="tx-receipt-label" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span id="tx-receipt-label" className="text-[12px] font-medium text-ink-2">
              Receipt (optional)
            </span>
            <Segmented
              options={receiptModeOptions}
              value={receiptMode}
              onChange={changeReceiptMode}
              ariaLabel="Receipt type"
              size="compact"
            />
          </div>
          <input
            ref={receiptFileRef}
            type="file"
            accept={RECEIPT_IMAGE_TYPES.join(',')}
            className="sr-only"
            tabIndex={-1}
            aria-label="Upload receipt image"
            onChange={(event) => void onReceiptFile(event)}
          />
          {receiptMode === 'image' ? (
            receiptImage ? (
              <div className="flex flex-col gap-2.5">
                <div className="overflow-hidden rounded-[14px] border border-border bg-muted">
                  <img
                    src={receiptImage}
                    alt="Receipt preview"
                    className="mx-auto max-h-[220px] w-full object-contain"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-[34px] px-3.5 text-xs font-medium"
                    disabled={receiptBusy}
                    onClick={() => receiptFileRef.current?.click()}
                  >
                    <Upload />
                    {receiptBusy ? 'Processing…' : 'Replace photo'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-[34px] px-3.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                    disabled={receiptBusy}
                    onClick={() => setReceiptImage('')}
                  >
                    <Trash2 />
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={receiptBusy}
                onClick={() => receiptFileRef.current?.click()}
                className="flex min-h-[108px] w-full flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-[var(--line-strong)] bg-muted px-4 py-4 text-center transition-colors hover:border-faint hover:bg-[var(--surface-3)] focus-visible:border-[var(--ink)] focus-visible:ring-[3px] focus-visible:ring-[var(--surface-3)] focus-visible:outline-none disabled:opacity-60"
              >
                <span className="grid h-8 w-8 place-items-center rounded-[9px] border border-border bg-card text-muted-foreground">
                  <Upload size={15} strokeWidth={1.8} aria-hidden />
                </span>
                <span className="text-sm font-medium text-foreground">
                  {receiptBusy ? 'Processing photo…' : 'Upload receipt photo'}
                </span>
                <span className="text-[12px] leading-[1.45] text-muted-foreground">
                  PNG, JPG, WebP or GIF · up to 8 MB
                </span>
              </button>
            )
          ) : null}
          {receiptMode === 'items' ? (
            <div className="flex flex-col gap-2">
              <p className="text-[12px] leading-[1.45] text-muted-foreground">
                List what you bought. Prices are optional.
              </p>
              {receiptItems.map((item, index) => (
                <div
                  key={item.id}
                  className="grid grid-cols-[minmax(0,1fr)_96px_34px] items-center gap-2"
                >
                  <Input
                    value={item.name}
                    onChange={(event) => updateReceiptItem(item.id, { name: event.target.value })}
                    placeholder="Item name"
                    aria-label={`Item ${index + 1} name`}
                    maxLength={120}
                  />
                  <Input
                    value={item.amount}
                    onChange={(event) => updateReceiptItem(item.id, { amount: event.target.value })}
                    placeholder="Price"
                    aria-label={`Item ${index + 1} price`}
                    inputMode="decimal"
                    autoComplete="off"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-[34px] w-[34px] rounded-[11px] text-muted-foreground hover:text-foreground"
                    aria-label={`Remove item ${index + 1}`}
                    onClick={() => removeReceiptItem(item.id)}
                  >
                    <X />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                className="h-[34px] self-start px-3.5 text-xs font-medium"
                onClick={addReceiptItem}
              >
                <Plus />
                Add item
              </Button>
            </div>
          ) : null}
          {errors.receipt ? (
            <p className="text-[12px] leading-[1.45] text-[var(--danger)]" role="alert">
              {errors.receipt}
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  )
}
