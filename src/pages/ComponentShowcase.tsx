import { useState } from 'react'
import { ArrowRight, Plus, Search } from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Label,
  Modal,
  Progress,
  Segmented,
  Select,
  Switch,
  Textarea,
} from '@/components/ui'

/**
 * Style-guide page for the Tailwind component library (src/components/ui).
 * Reachable at #/components. Safe to delete once the migration is complete.
 */
export default function ComponentShowcase() {
  const [currency, setCurrency] = useState('USD')
  const [enabled, setEnabled] = useState(true)
  const [range, setRange] = useState<'3M' | '6M' | '1Y'>('6M')
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl space-y-6 bg-background p-6 text-foreground sm:p-10">
      <header className="space-y-2">
        <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
          Component library
        </p>
        <h1 className="font-serif text-3xl tracking-tight">Tailwind + ui/</h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          These primitives use the app&apos;s existing design tokens, so they follow the light/dark
          theme from Settings. Every page in the app is built from these components.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Buttons</CardTitle>
          <CardDescription>Variants and sizes from buttonVariants.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button>Default</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
          <Button size="sm">
            <Plus /> Small
          </Button>
          <Button size="icon" aria-label="Next">
            <ArrowRight />
          </Button>
          <Button disabled>Disabled</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Form controls</CardTitle>
          <CardDescription>Input, Textarea and Label.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="demo-name">Name</Label>
            <Input id="demo-name" placeholder="Groceries" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="demo-amount">Amount</Label>
            <Input id="demo-amount" inputMode="decimal" placeholder="0.00" />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="demo-note">Note</Label>
            <Textarea id="demo-note" placeholder="Optional note…" rows={3} />
          </div>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="ghost">Cancel</Button>
          <Button>Save</Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Badges &amp; finance tokens</CardTitle>
          <CardDescription>
            Semantic colours map to the existing income/expense variables.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="income">+$1,250.00 income</Badge>
          <Badge variant="expense">-$84.20 expense</Badge>
          <Badge variant="warning" dot>
            Near limit
          </Badge>
          <Badge variant="expense" dot>
            Over limit
          </Badge>
          <span className="text-sm text-income tabular-nums">Income token</span>
          <span className="text-sm text-expense tabular-nums">Expense token</span>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Select, Switch &amp; Field</CardTitle>
          <CardDescription>Native select, toggle switch, and the field wrapper.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Primary currency" htmlFor="demo-currency" hint="Used for totals.">
            <Select
              id="demo-currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              options={[
                { value: 'USD', label: 'USD — US dollar' },
                { value: 'EUR', label: 'EUR — Euro' },
              ]}
            />
          </Field>
          <div className="flex items-end justify-between gap-4 pb-1">
            <div>
              <p className="text-sm font-medium text-ink-2">Budget alerts</p>
              <p className="mt-0.5 text-sm text-muted-foreground">When a category reaches 85%.</p>
            </div>
            <Switch checked={enabled} onChange={setEnabled} label="Budget alerts" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Progress &amp; Segmented</CardTitle>
          <CardDescription>Tones and heights, plus the compact segmented control.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Segmented
            options={[
              { value: '3M' as const, label: '3M' },
              { value: '6M' as const, label: '6M' },
              { value: '1Y' as const, label: '1Y' },
            ]}
            value={range}
            onChange={setRange}
            ariaLabel="Time range"
            size="compact"
          />
          <div className="space-y-2.5">
            <Progress value={0.72} tone="positive" label="Positive" />
            <Progress value={0.85} tone="warning" label="Warning" />
            <Progress value={1.07} tone="danger" label="Danger" />
            <Progress value={0.45} tone="ink" height="sm" label="Ink small" />
            <Progress value={0.6} tone="neutral" height="sm" label="Neutral small" />
            <div className="rounded-[10px] bg-[var(--panel)] p-3">
              <Progress value={0.66} tone="light" label="Light on dark" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dialogs</CardTitle>
          <CardDescription>Radix-backed Modal and ConfirmDialog.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button onClick={() => setModalOpen(true)}>Open modal</Button>
          <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
            Delete…
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <EmptyState
            compact
            icon={Search}
            title="No results"
            description="Try a broader search or clear the active filters."
            action={
              <Button variant="outline" size="sm">
                Clear search
              </Button>
            }
          />
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Demo modal"
        description="Radix Dialog with the legacy modal metrics."
        footer={
          <>
            <Button
              variant="ghost"
              className="h-10 px-4 text-[12px] font-medium"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="h-10 px-4 text-[12px] font-medium"
              onClick={() => setModalOpen(false)}
            >
              Save changes
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-[18px]">
          <Field label="Name" htmlFor="demo-modal-name" hint="Focus lands here via data-autofocus.">
            <Input id="demo-modal-name" data-autofocus placeholder="e.g. Groceries" />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => setConfirmOpen(false)}
        title="Delete this demo?"
        description="This is a sample confirmation dialog."
        confirmLabel="Delete demo"
      />
    </main>
  )
}
