import { useMemo, useState } from 'react'
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { Badge, Button, Card, Progress, ConfirmDialog } from '@/components/ui'

import { ActionMenu } from '../components/ActionMenu'
import { GoalModal } from '../components/GoalModal'
import { AddMoneyModal } from '../components/AddMoneyModal'
import { useApp } from '../store'
import { useFormat } from '../lib/useFormat'
import { iconFor } from '../lib/icons'
import type { Goal } from '../types'

const microClass = 'font-sans text-xs font-medium tracking-[0.01em] text-muted-foreground'

export default function Savings() {
  const {
    state: { goals },
    deleteGoal,
    notify,
  } = useApp()
  const fmt = useFormat()
  const [editor, setEditor] = useState<{ open: boolean; goal: Goal | null }>({
    open: false,
    goal: null,
  })
  const [addTarget, setAddTarget] = useState<Goal | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null)

  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0)
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0)
  const totalRemaining = Math.max(0, totalTarget - totalSaved)
  const overallProgress = totalTarget > 0 ? totalSaved / totalTarget : 0
  const completed = goals.filter((goal) => goal.saved >= goal.target).length

  const nextGoal = useMemo(
    () =>
      goals
        .filter((goal) => goal.saved < goal.target)
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate))[0] ?? null,
    [goals],
  )

  return (
    <>
      <PageHeader
        title="Savings"
        subtitle="Money set aside for what comes next."
        actions={
          <Button
            className="h-10 px-4 text-[12px] font-medium max-[760px]:flex-1"
            onClick={() => setEditor({ open: true, goal: null })}
          >
            <Plus />
            New goal
          </Button>
        }
      />

      <div className="flex flex-col gap-[18px] min-[761px]:gap-6">
        <Card className="grid grid-cols-1 gap-[22px] rounded-[20px] p-6 min-[761px]:p-8 min-[1181px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] min-[1181px]:gap-8">
          <div className="min-w-0">
            <span className={microClass}>Total saved</span>
            <p className="mt-2.5 mb-4 flex flex-wrap items-baseline gap-2">
              <strong className="font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.018em] text-foreground tabular-nums min-[761px]:text-[32px]">
                {fmt.money(totalSaved)}
              </strong>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                of {fmt.money(totalTarget)}
              </span>
            </p>
            <Progress value={overallProgress} tone="ink" label="Overall savings progress" />
            <div className="mt-2.5 flex items-center justify-between gap-4 text-xs text-muted-foreground">
              <span>{Math.round(overallProgress * 100)}% funded</span>
              <span className="tabular-nums">{fmt.money(totalRemaining)} remaining</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-6 self-center max-[1180px]:border-t max-[1180px]:border-border max-[1180px]:pt-5 max-[560px]:grid-cols-2 min-[1181px]:border-l min-[1181px]:pl-8 max-[560px]:[&>div:last-child]:col-span-full">
            <div className="min-w-0">
              <span className={microClass}>Active goals</span>
              <strong className="mt-[7px] block truncate text-[16px] font-medium tracking-[-0.015em] text-foreground tabular-nums">
                {goals.length - completed}
              </strong>
              <span className="mt-[3px] block truncate text-[12px] text-muted-foreground">
                {completed} completed
              </span>
            </div>
            <div className="min-w-0">
              <span className={microClass}>Next milestone</span>
              <strong className="mt-[7px] block truncate text-[16px] font-medium tracking-[-0.015em] text-foreground">
                {nextGoal?.name ?? 'All goals reached'}
              </strong>
              <span className="mt-[3px] block truncate text-[12px] text-muted-foreground">
                {nextGoal ? `Target ${fmt.date(nextGoal.targetDate)}` : 'Nothing left to fund'}
              </span>
            </div>
            <div className="min-w-0">
              <span className={microClass}>Average goal</span>
              <strong className="mt-[7px] block truncate text-[16px] font-medium tracking-[-0.015em] text-foreground tabular-nums">
                {fmt.money(goals.length ? totalSaved / goals.length : 0)}
              </strong>
              <span className="mt-[3px] block truncate text-[12px] text-muted-foreground">
                Set aside per goal
              </span>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-5 min-[761px]:grid-cols-2 min-[1181px]:grid-cols-3">
          {goals.map((goal) => {
            const Icon = iconFor(goal.icon)
            const progress = goal.target > 0 ? goal.saved / goal.target : 0
            const complete = goal.saved >= goal.target
            return (
              <Card
                className="min-w-0 rounded-[20px] p-[22px] px-6 pb-6 transition-colors hover:border-[var(--line-strong)] min-[761px]:px-8 min-[761px]:pt-7 min-[761px]:pb-[30px]"
                key={goal.id}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <span
                    className="grid h-[42px] w-[42px] flex-none place-items-center rounded-[13px]"
                    style={{
                      color: goal.color,
                      background: `color-mix(in srgb, ${goal.color} 13%, var(--surface))`,
                    }}
                  >
                    <Icon size={20} strokeWidth={1.6} aria-hidden />
                  </span>
                  <ActionMenu
                    label={`Options for ${goal.name}`}
                    items={[
                      {
                        label: 'Edit goal',
                        icon: Pencil,
                        onSelect: () => setEditor({ open: true, goal }),
                      },
                      {
                        label: 'Delete goal',
                        icon: Trash2,
                        danger: true,
                        onSelect: () => setDeleteTarget(goal),
                      },
                    ]}
                  />
                </div>
                <h2 className="mt-4 truncate text-base leading-[1.3] font-medium tracking-[-0.025em] text-foreground">
                  {goal.name}
                </h2>
                <p className="mt-[5px] flex items-center gap-[5px] text-[12px] text-muted-foreground">
                  <CalendarDays size={13} strokeWidth={1.7} aria-hidden />
                  Target {fmt.date(goal.targetDate)}
                </p>
                <div className="mt-5 mb-[11px] flex flex-wrap items-baseline gap-1.5">
                  <strong className="font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.018em] text-foreground tabular-nums">
                    {fmt.money(goal.saved)}
                  </strong>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    of {fmt.money(goal.target)}
                  </span>
                </div>
                <Progress value={progress} tone="ink" height="sm" label={`${goal.name} progress`} />
                <div className="mt-[13px] flex items-center justify-between gap-2.5">
                  <span className="text-[12px] text-muted-foreground tabular-nums">
                    {Math.round(progress * 100)}% funded
                  </span>
                  {complete ? (
                    <Badge variant="income" dot>
                      Completed
                    </Badge>
                  ) : (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 py-0.5 text-xs font-medium text-ink-2 transition-colors hover:text-foreground hover:underline hover:underline-offset-[3px]"
                      onClick={() => setAddTarget(goal)}
                    >
                      <Plus size={13} strokeWidth={2} aria-hidden />
                      Entry
                    </button>
                  )}
                </div>
              </Card>
            )
          })}
          <button
            type="button"
            className="col-span-full flex min-h-16 items-center gap-3.5 rounded-[18px] border border-dashed border-[var(--line-strong)] bg-card px-5 py-3.5 text-left transition-colors hover:border-foreground min-[761px]:min-h-[68px]"
            onClick={() => setEditor({ open: true, goal: null })}
          >
            <span className="grid h-9 w-9 flex-none place-items-center rounded-[11px] bg-muted text-foreground">
              <Plus size={17} strokeWidth={1.8} aria-hidden />
            </span>
            <span className="flex flex-col gap-px">
              <strong className="text-[12px] font-medium text-ink-2">New savings goal</strong>
              <span className="max-w-[420px] text-[12px] leading-[1.45] text-muted-foreground">
                Set a target and a date to work toward.
              </span>
            </span>
          </button>
        </div>
      </div>

      <GoalModal
        open={editor.open}
        onClose={() => setEditor({ open: false, goal: null })}
        goal={editor.goal}
      />

      <AddMoneyModal
        open={Boolean(addTarget)}
        onClose={() => setAddTarget(null)}
        goal={addTarget}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteGoal(deleteTarget.id)
          notify('Savings goal deleted')
        }}
        title="Delete this savings goal?"
        description={
          deleteTarget
            ? `“${deleteTarget.name}” and its progress will be removed. Account balances are not affected.`
            : ''
        }
        confirmLabel="Delete goal"
      />
    </>
  )
}
