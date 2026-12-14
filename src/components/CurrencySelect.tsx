import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../store'
import { Button, Field, Input, Modal, Select } from '@/components/ui'
import type { Currency } from '../types'

const CUSTOM = '__custom__'

/**
 * Currency picker shared by Settings, accounts and transactions. Adds a
 * "Custom…" entry that collects a name, abbreviation and optional symbol.
 */
export function CurrencySelect({
  value,
  onChange,
  ariaLabel,
  className,
}: {
  value: Currency
  onChange: (code: Currency) => void
  ariaLabel?: string
  className?: string
}) {
  const { state } = useApp()
  const [open, setOpen] = useState(false)

  const options = [
    ...state.currencies.map((def) => ({
      value: def.code,
      label: `${def.code} — ${def.name}`,
    })),
    { value: CUSTOM, label: 'Custom…' },
  ]

  return (
    <>
      <Select
        aria-label={ariaLabel}
        className={className}
        value={value}
        onChange={(event) => {
          const next = event.target.value
          if (next === CUSTOM) {
            setOpen(true)
            return
          }
          onChange(next)
        }}
        options={options}
      />
      <CurrencyDialog
        open={open}
        onClose={() => setOpen(false)}
        onAdded={(code) => {
          setOpen(false)
          onChange(code)
        }}
      />
    </>
  )
}

const SUGGESTED_NAME = 'e.g. British pound'
const SUGGESTED_CODE = 'GBP'

function CurrencyDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean
  onClose: () => void
  onAdded: (code: Currency) => void
}) {
  const { state, addCurrency, notify } = useApp()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [symbol, setSymbol] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName('')
    setCode('')
    setSymbol('')
    setError(null)
  }, [open])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const nextCode = code.trim().toUpperCase()
    const nextName = name.trim()
    if (!nextName) {
      setError('Give the currency a name.')
      return
    }
    if (!/^[A-Z0-9]{2,6}$/.test(nextCode)) {
      setError('Use a 2–6 character abbreviation, e.g. GBP.')
      return
    }
    if (state.currencies.some((def) => def.code === nextCode)) {
      setError(`${nextCode} is already in the list.`)
      return
    }
    addCurrency({
      code: nextCode,
      name: nextName,
      symbol: symbol.trim() || undefined,
    })
    notify(`${nextCode} added`)
    onAdded(nextCode)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a currency"
      description="Name it, give it an abbreviation, and add a symbol if you have one."
      footer={
        <>
          <Button variant="ghost" className="h-10 px-4 text-[12px] font-medium" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="currency-form" className="h-10 px-4 text-[12px] font-medium">
            Add currency
          </Button>
        </>
      }
    >
      <form id="currency-form" className="flex flex-col gap-[18px]" onSubmit={submit}>
        <Field label="Name" htmlFor="currency-name" error={error}>
          <Input
            id="currency-name"
            data-autofocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={SUGGESTED_NAME}
            maxLength={32}
            aria-invalid={Boolean(error)}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 min-[561px]:grid-cols-2">
          <Field label="Abbreviation" htmlFor="currency-code" hint="Shown in lists and totals.">
            <Input
              id="currency-code"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder={SUGGESTED_CODE}
              maxLength={6}
              autoComplete="off"
              spellCheck={false}
              className="uppercase tabular-nums"
            />
          </Field>
          <Field
            label="Symbol (optional)"
            htmlFor="currency-symbol"
            hint="Blank uses the abbreviation."
          >
            <Input
              id="currency-symbol"
              value={symbol}
              onChange={(event) => setSymbol(event.target.value)}
              placeholder="£"
              maxLength={4}
              autoComplete="off"
            />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
