import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useApp } from '../store'
import { useFormat } from '../lib/useFormat'
import { formatMonth } from '../lib/format'
import type { Budget } from '../types'
import { Button, Field, Input, Modal, Select } from '@/components/ui'

export function BudgetModal({
  open,
  onClose,
  month,
  budget,
}: {
  open: boolean
  onClose: () => void
  month: string
  budget: Budget | null
}) {
  const {
    state: { categories, budgets },
    addBudget,
    updateBudget,
    notify,
  } = useApp()
  const fmt = useFormat()
  const [categoryId, setCategoryId] = useState('')
  const [limit, setLimit] = useState('')
  const [error, setError] = useState<string | null>(null)

  const available = useMemo(() => {
    const taken = new Set(
      budgets.filter((item) => item.month === month).map((item) => item.categoryId),
    )
    return categories.filter(
      (category) =>
        category.type === 'expense' &&
        (category.id === budget?.categoryId || !taken.has(category.id)),
    )
  }, [budget?.categoryId, budgets, categories, month])

  useEffect(() => {
    if (!open) return
    setError(null)
    if (budget) {
      setCategoryId(budget.categoryId)
      setLimit(String(Number(fmt.toDisplay(budget.limit).toFixed(2))))
    } else {
      setCategoryId(available[0]?.id ?? '')
      setLimit('')
    }
  }, [open, budget, available, fmt])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const amount = Number(limit)
    if (!categoryId) {
      setError('Choose a category for this budget.')
      return
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a limit greater than zero.')
      return
    }
    const payload = {
      categoryId,
      month,
      limit: Number(fmt.fromDisplay(amount).toFixed(2)),
    }
    if (budget) {
      updateBudget(budget.id, payload)
      notify('Budget updated')
    } else {
      addBudget(payload)
      notify('Budget created')
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={budget ? 'Edit budget' : 'New budget'}
      description={`${formatMonth(month)} · set a spending limit for one category.`}
      footer={
        <>
          <Button variant="ghost" className="h-10 px-4 text-[12px] font-medium" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="budget-form" className="h-10 px-4 text-[12px] font-medium">
            {budget ? 'Save changes' : 'Create budget'}
          </Button>
        </>
      }
    >
      <form id="budget-form" className="flex flex-col gap-[18px]" onSubmit={submit}>
        <Field label="Category" htmlFor="budget-category">
          <Select
            id="budget-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            disabled={Boolean(budget)}
            options={available.map((category) => ({
              value: category.id,
              label: category.name,
            }))}
          />
        </Field>
        <Field
          label={`Monthly limit (${fmt.currencyCode})`}
          htmlFor="budget-limit"
          error={error}
          hint="You can change this at any time."
        >
          <Input
            id="budget-limit"
            data-autofocus
            type="number"
            inputMode="decimal"
            min="0"
            step={fmt.currencyCode === 'USD' ? '0.01' : '1'}
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
            placeholder="0.00"
            aria-invalid={Boolean(error)}
          />
        </Field>
      </form>
    </Modal>
  )
}
