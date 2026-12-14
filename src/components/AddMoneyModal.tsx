import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownToLine } from 'lucide-react'
import { useApp } from '../store'
import { useFormat } from '../lib/useFormat'
import { iconFor } from '../lib/icons'
import type { Goal } from '../types'
import { Button, Field, Input, Modal, Progress } from '@/components/ui'

export function AddMoneyModal({
  open,
  onClose,
  goal,
}: {
  open: boolean
  onClose: () => void
  goal: Goal | null
}) {
  const { addToGoal, notify } = useApp()
  const fmt = useFormat()
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setAmount('')
    setError(null)
  }, [open])

  if (!goal) return null

  const Icon = iconFor(goal.icon)
  const remaining = Math.max(0, goal.target - goal.saved)
  const progress = goal.target > 0 ? goal.saved / goal.target : 0
  const quickAmounts = fmt.currencyCode === 'USD' ? [50, 100, 250] : [100000, 500000, 1000000]

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = Number(amount)
    if (!Number.isFinite(value) || value === 0) {
      setError('Enter an amount. Use a negative value to withdraw.')
      return
    }
    if (value < 0 && Math.abs(value) > fmt.toDisplay(goal.saved)) {
      setError(`You can withdraw up to ${fmt.money(goal.saved)}.`)
      return
    }
    const usd = fmt.fromDisplay(value)
    addToGoal(goal.id, usd)
    if (usd < 0) {
      notify(`${fmt.money(Math.abs(usd))} withdrawn from ${goal.name}`)
    } else {
      notify(`${fmt.money(Math.min(usd, remaining))} added to ${goal.name}`)
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add entry"
      description="Add to the goal, or use a negative amount to withdraw from it."
      size="sm"
      footer={
        <>
          <Button variant="ghost" className="h-10 px-4 text-[12px] font-medium" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="add-money-form" className="h-10 px-4 text-[12px] font-medium">
            Add entry
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5 rounded-[14px] border border-border bg-muted p-3.5">
          <span
            className="grid h-[42px] w-[42px] flex-none place-items-center rounded-[13px]"
            style={{
              color: goal.color,
              background: `color-mix(in srgb, ${goal.color} 14%, var(--surface))`,
            }}
          >
            <Icon size={19} strokeWidth={1.6} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-[12px] font-medium text-foreground">
              {goal.name}
            </strong>
            <span className="block text-[12px] text-muted-foreground tabular-nums">
              {fmt.money(goal.saved)} of {fmt.money(goal.target)}
            </span>
          </div>
          <span className="text-[12px] whitespace-nowrap text-faint tabular-nums">
            {fmt.money(remaining)} to go
          </span>
        </div>
        <Progress value={progress} tone="ink" height="sm" />
        <form id="add-money-form" className="flex flex-col gap-[18px]" onSubmit={submit}>
          <Field label={`Amount (${fmt.currencyCode})`} htmlFor="add-money-amount" error={error}>
            <Input
              id="add-money-amount"
              data-autofocus
              type="number"
              inputMode="decimal"
              step={fmt.currencyCode === 'USD' ? '0.01' : '1'}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="e.g. 250 or -100"
              aria-invalid={Boolean(error)}
            />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {quickAmounts.map((value) => (
              <button
                key={value}
                type="button"
                className="inline-flex h-[34px] items-center gap-[5px] rounded-[10px] border border-border bg-card px-[11px] text-[12px] font-medium text-ink-2 transition-colors hover:border-[var(--accent)] hover:bg-card hover:text-[var(--accent)]"
                onClick={() => setAmount(String(value))}
              >
                <ArrowDownToLine size={13} strokeWidth={1.8} aria-hidden />
                {fmt.native(value, fmt.currencyCode)}
              </button>
            ))}
            <button
              type="button"
              className="inline-flex h-[34px] items-center gap-[5px] rounded-[10px] border border-border bg-card px-[11px] text-[12px] font-medium text-ink-2 transition-colors hover:border-[var(--accent)] hover:bg-card hover:text-[var(--accent)]"
              onClick={() => setAmount(String(Number(fmt.toDisplay(remaining).toFixed(2))))}
            >
              Full amount
            </button>
          </div>
        </form>
      </div>
    </Modal>
  )
}
