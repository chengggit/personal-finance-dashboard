import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useApp } from '../store'
import { CATEGORY_COLORS, CATEGORY_ICON_OPTIONS, iconFor } from '../lib/icons'
import type { Category, CategoryType } from '../types'
import { Badge, Button, Field, Input, Modal, Segmented } from '@/components/ui'
import { cn } from '@/lib/utils'

export function CategoryModal({
  open,
  onClose,
  category,
  defaultType = 'expense',
}: {
  open: boolean
  onClose: () => void
  category: Category | null
  defaultType?: CategoryType
}) {
  const {
    state: { categories, transactions },
    addCategory,
    updateCategory,
    notify,
  } = useApp()
  const [type, setType] = useState<CategoryType>(defaultType)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('Shapes')
  const [error, setError] = useState<string | null>(null)

  const usage = useMemo(
    () =>
      category
        ? transactions.filter((transaction) => transaction.categoryId === category.id).length
        : 0,
    [category, transactions],
  )
  const typeLocked = Boolean(category && usage > 0)
  const PreviewIcon = iconFor(icon)
  const tone = category?.color ?? CATEGORY_COLORS[(categories.length + 1) % CATEGORY_COLORS.length]

  useEffect(() => {
    if (!open) return
    setError(null)
    if (category) {
      setType(category.type)
      setName(category.name)
      setIcon(category.icon)
    } else {
      setType(defaultType)
      setName('')
      setIcon(defaultType === 'income' ? 'CirclePlus' : 'Shapes')
    }
  }, [open, category, defaultType])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Give the category a name.')
      return
    }
    const duplicate = categories.some(
      (item) =>
        item.id !== category?.id &&
        item.type === type &&
        item.name.toLowerCase() === trimmed.toLowerCase(),
    )
    if (duplicate) {
      setError('A category with this name already exists.')
      return
    }
    const payload = { name: trimmed, type, icon, color: tone }
    if (category) {
      updateCategory(category.id, payload)
      notify('Category updated')
    } else {
      addCategory(payload)
      notify('Category created')
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={category ? 'Edit category' : 'New category'}
      description="Choose a name and icon used across the workspace."
      footer={
        <>
          <Button variant="ghost" className="h-10 px-4 text-[12px] font-medium" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="category-form" className="h-10 px-4 text-[12px] font-medium">
            {category ? 'Save changes' : 'Create category'}
          </Button>
        </>
      }
    >
      <form id="category-form" className="flex flex-col gap-[18px]" onSubmit={submit}>
        <div className="flex items-center gap-[13px] rounded-[14px] border border-border bg-muted p-3.5">
          <span
            className="grid h-12 w-12 flex-none place-items-center rounded-[10px]"
            style={{
              color: tone,
              background: `color-mix(in srgb, ${tone} 13%, var(--surface))`,
            }}
            aria-hidden
          >
            <PreviewIcon size={22} strokeWidth={1.6} />
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-sm font-medium text-foreground">
              {name.trim() || 'Category name'}
            </strong>
            <span className="mt-0.5 block text-[12px] text-muted-foreground">
              {type === 'expense' ? 'Expense category' : 'Income category'}
            </span>
          </div>
          <Badge variant="secondary">{type === 'expense' ? 'Expense' : 'Income'}</Badge>
        </div>

        {typeLocked ? (
          <div className="flex flex-col">
            <span className="mb-[7px] block text-[12px] font-medium text-ink-2">Type</span>
            <div className="flex items-center gap-[9px]">
              <Badge variant="secondary">{type === 'expense' ? 'Expense' : 'Income'}</Badge>
              <p className="text-[12px] text-faint">
                Type cannot change while transactions use this category.
              </p>
            </div>
          </div>
        ) : (
          <Field label="Type">
            <Segmented
              options={[
                { value: 'expense' as const, label: 'Expense' },
                { value: 'income' as const, label: 'Income' },
              ]}
              value={type}
              onChange={setType}
              ariaLabel="Category type"
              full
            />
          </Field>
        )}

        <Field label="Name" htmlFor="category-name" error={error}>
          <Input
            id="category-name"
            data-autofocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Groceries"
            aria-invalid={Boolean(error)}
          />
        </Field>

        <div className="flex min-w-0 flex-col">
          <span className="mb-[7px] block text-[12px] font-medium text-ink-2">Icon</span>
          <div
            className="grid grid-cols-6 gap-1.5 min-[601px]:grid-cols-7 min-[901px]:grid-cols-8"
            role="group"
            aria-label="Category icon"
          >
            {CATEGORY_ICON_OPTIONS.map((option) => {
              const Icon = iconFor(option)
              return (
                <button
                  key={option}
                  type="button"
                  className={cn(
                    'grid aspect-square place-items-center rounded-[10px] border border-border bg-card text-muted-foreground transition-colors hover:border-[var(--line-strong)] hover:bg-muted hover:text-foreground',
                    icon === option &&
                      'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-[inset_0_0_0_1px_var(--accent)]',
                  )}
                  aria-label={option.replace(/([a-z0-9])([A-Z])/g, '$1 $2')}
                  aria-pressed={icon === option}
                  onClick={() => setIcon(option)}
                >
                  <Icon size={16} strokeWidth={1.7} aria-hidden />
                </button>
              )
            })}
          </div>
        </div>
      </form>
    </Modal>
  )
}
