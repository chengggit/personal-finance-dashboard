import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../store'
import { useFormat } from '../lib/useFormat'
import { iconFor } from '../lib/icons'
import { GOAL_ICONS } from '../lib/goals'
import type { Goal } from '../types'
import { Button, DatePicker, Field, Input, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'

export function GoalModal({
  open,
  onClose,
  goal,
}: {
  open: boolean
  onClose: () => void
  goal: Goal | null
}) {
  const { addGoal, updateGoal, notify } = useApp()
  const fmt = useFormat()
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [saved, setSaved] = useState('')
  const [targetDate, setTargetDate] = useState('2027-06-01')
  const [icon, setIcon] = useState('Target')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (goal) {
      setName(goal.name)
      setTarget(String(Number(fmt.toDisplay(goal.target).toFixed(2))))
      setSaved(String(Number(fmt.toDisplay(goal.saved).toFixed(2))))
      setTargetDate(goal.targetDate)
      setIcon(goal.icon)
    } else {
      setName('')
      setTarget('')
      setSaved('0')
      setTargetDate('2027-06-01')
      setIcon('Target')
    }
  }, [open, goal, fmt])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const targetValue = Number(target)
    const savedValue = Number(saved || '0')
    if (!name.trim()) {
      setError('Give the goal a name.')
      return
    }
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      setError('Enter a target amount greater than zero.')
      return
    }
    if (!Number.isFinite(savedValue) || savedValue < 0) {
      setError('Enter a valid amount saved so far.')
      return
    }
    if (!targetDate) {
      setError('Choose a target date.')
      return
    }
    const iconMeta = GOAL_ICONS.find((item) => item.name === icon)
    const payload = {
      name: name.trim(),
      target: Number(fmt.fromDisplay(targetValue).toFixed(2)),
      saved: Number(fmt.fromDisplay(savedValue).toFixed(2)),
      targetDate,
      icon,
      color: iconMeta?.color ?? goal?.color ?? '#6C7F96',
    }
    if (goal) {
      updateGoal(goal.id, payload)
      notify('Goal updated')
    } else {
      addGoal(payload)
      notify('Savings goal created')
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Edit savings goal' : 'New savings goal'}
      description={
        goal
          ? 'Adjust the target, date, or amount set aside.'
          : 'Name the goal, set a target, and choose the date you are working toward.'
      }
      footer={
        <>
          <Button variant="ghost" className="h-10 px-4 text-[12px] font-medium" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="goal-form" className="h-10 px-4 text-[12px] font-medium">
            {goal ? 'Save changes' : 'Create goal'}
          </Button>
        </>
      }
    >
      <form id="goal-form" className="flex flex-col gap-[18px]" onSubmit={submit}>
        <Field label="Goal name" htmlFor="goal-name" error={error}>
          <Input
            id="goal-name"
            data-autofocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Winter in Japan"
            aria-invalid={Boolean(error)}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 min-[761px]:grid-cols-2">
          <Field label={`Target amount (${fmt.currencyCode})`} htmlFor="goal-target">
            <Input
              id="goal-target"
              type="number"
              inputMode="decimal"
              min="0"
              step={fmt.currencyCode === 'USD' ? '0.01' : '1'}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              placeholder="0.00"
            />
          </Field>
          <Field label={`Saved so far (${fmt.currencyCode})`} htmlFor="goal-saved">
            <Input
              id="goal-saved"
              type="number"
              inputMode="decimal"
              min="0"
              step={fmt.currencyCode === 'USD' ? '0.01' : '1'}
              value={saved}
              onChange={(event) => setSaved(event.target.value)}
              placeholder="0.00"
            />
          </Field>
        </div>

        <Field label="Target date" htmlFor="goal-date">
          <DatePicker
            id="goal-date"
            value={targetDate}
            onChange={setTargetDate}
            aria-label="Target date"
          />
        </Field>

        <div className="flex min-w-0 flex-col">
          <span className="mb-[7px] block text-[12px] font-medium text-ink-2">Icon</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Goal icon">
            {GOAL_ICONS.map((option) => {
              const Icon = iconFor(option.name)
              return (
                <button
                  key={option.name}
                  type="button"
                  className={cn(
                    'grid h-10 w-10 place-items-center rounded-[10px] border border-border bg-card text-muted-foreground transition-colors hover:border-[var(--line-strong)] hover:bg-muted hover:text-foreground',
                    icon === option.name &&
                      'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-[inset_0_0_0_1px_var(--accent)]',
                  )}
                  aria-label={option.label}
                  aria-pressed={icon === option.name}
                  onClick={() => setIcon(option.name)}
                >
                  <Icon size={17} strokeWidth={1.7} aria-hidden />
                </button>
              )
            })}
          </div>
        </div>
      </form>
    </Modal>
  )
}
