import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { Button, Card, ConfirmDialog } from '@/components/ui'

import { ActionMenu } from '../components/ActionMenu'
import { CategoryMark } from '../components/finance'
import { CategoryModal } from '../components/CategoryModal'
import { useApp } from '../store'
import { useFormat } from '../lib/useFormat'
import { categoryIncomeUSD, categorySpendUSD } from '../lib/calc'
import { CURRENT_MONTH } from '../lib/format'
import type { Category, CategoryType } from '../types'

export default function Categories() {
  const {
    state: { categories, transactions, budgets },
    deleteCategory,
    notify,
  } = useApp()
  const fmt = useFormat()
  const [editor, setEditor] = useState<{
    open: boolean
    category: Category | null
    type: CategoryType
  }>({ open: false, category: null, type: 'expense' })
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  const usage = useMemo(() => {
    const map = new Map<string, number>()
    for (const transaction of transactions) {
      map.set(transaction.categoryId, (map.get(transaction.categoryId) ?? 0) + 1)
    }
    return map
  }, [transactions])

  const budgetByCategory = useMemo(
    () =>
      new Map(
        budgets
          .filter((budget) => budget.month === CURRENT_MONTH)
          .map((budget) => [budget.categoryId, budget.limit]),
      ),
    [budgets],
  )

  const expenseCategories = categories.filter((category) => category.type === 'expense')
  const incomeCategories = categories.filter((category) => category.type === 'income')
  const monthSpend = expenseCategories.reduce(
    (sum, category) => sum + categorySpendUSD(transactions, category.id, CURRENT_MONTH),
    0,
  )
  const monthIncome = incomeCategories.reduce(
    (sum, category) => sum + categoryIncomeUSD(transactions, category.id, CURRENT_MONTH),
    0,
  )

  const openNew = (type: CategoryType) => setEditor({ open: true, category: null, type })

  const renderPanel = (
    title: string,
    description: string,
    list: Category[],
    total: number,
    type: CategoryType,
  ) => (
    <Card className="min-w-0 rounded-[20px]">
      <div className="relative flex items-start justify-between gap-[18px] px-6 pt-6 pb-3.5 before:absolute before:right-6 before:bottom-0 before:left-6 before:h-px before:bg-border min-[761px]:px-8 min-[761px]:pt-8 min-[761px]:pb-4 min-[761px]:before:right-8 min-[761px]:before:left-8">
        <div>
          <h2 className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.012em] text-foreground">
            {title}
            <span className="rounded-full border border-border bg-muted px-[7px] py-[2px] font-sans text-[10px] font-medium text-faint tabular-nums">
              {list.length}
            </span>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {description} · <span className="tabular-nums">{fmt.money(total)}</span> this month
          </p>
        </div>
        <Button
          variant="outline"
          className="h-[34px] flex-none px-3.5 text-xs font-medium"
          onClick={() => openNew(type)}
        >
          <Plus />
          Add
        </Button>
      </div>
      <div className="px-3 pt-2 pb-3.5 min-[761px]:px-5 min-[761px]:pt-2.5 min-[761px]:pb-5">
        {list.map((category) => {
          const amount =
            type === 'expense'
              ? categorySpendUSD(transactions, category.id, CURRENT_MONTH)
              : categoryIncomeUSD(transactions, category.id, CURRENT_MONTH)
          const budget = budgetByCategory.get(category.id)
          const deletable = !['cat-other-expense', 'cat-other-income'].includes(category.id)
          return (
            <div
              className="flex min-h-[58px] items-center gap-3 rounded-[12px] px-3 py-2 transition-colors hover:bg-muted"
              key={category.id}
            >
              <CategoryMark category={category} size={36} />
              <div className="min-w-0 flex-1">
                <strong className="block truncate text-sm font-medium tracking-[-0.005em] text-foreground">
                  {category.name}
                </strong>
                <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                  {usage.get(category.id) ?? 0}{' '}
                  {(usage.get(category.id) ?? 0) === 1 ? 'transaction' : 'transactions'}
                  {budget ? ` · ${fmt.money(budget)} budget` : ''}
                </span>
              </div>
              <span className="text-sm font-medium whitespace-nowrap text-ink-2 tabular-nums">
                {fmt.money(amount)}
              </span>
              <ActionMenu
                label={`Options for ${category.name}`}
                items={[
                  {
                    label: 'Edit category',
                    icon: Pencil,
                    onSelect: () =>
                      setEditor({
                        open: true,
                        category,
                        type: category.type,
                      }),
                  },
                  ...(deletable
                    ? [
                        {
                          label: 'Delete category',
                          icon: Trash2,
                          danger: true,
                          onSelect: () => setDeleteTarget(category),
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          )
        })}
      </div>
    </Card>
  )

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="How your income and spending is grouped."
        actions={
          <Button
            className="h-10 px-4 text-[12px] font-medium max-[760px]:flex-1"
            onClick={() => openNew('expense')}
          >
            <Plus />
            New category
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 min-[1181px]:grid-cols-2">
        {renderPanel(
          'Expense categories',
          'Spending groups used by budgets and reports.',
          expenseCategories,
          monthSpend,
          'expense',
        )}
        {renderPanel(
          'Income categories',
          'Sources of money coming in.',
          incomeCategories,
          monthIncome,
          'income',
        )}
      </div>

      <CategoryModal
        open={editor.open}
        onClose={() => setEditor({ open: false, category: null, type: 'expense' })}
        category={editor.category}
        defaultType={editor.type}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteCategory(deleteTarget.id)
          notify('Category deleted')
        }}
        title="Delete this category?"
        description={
          deleteTarget
            ? `“${deleteTarget.name}” will be removed. Linked transactions move to ${
                deleteTarget.type === 'expense' ? 'Other' : 'Other income'
              }, and any budget for it is removed.`
            : ''
        }
        confirmLabel="Delete category"
      />
    </>
  )
}
