# Architecture

How the codebase is put together, and the behaviours that matter when changing
it. For the visual language see [`DESIGN.md`](DESIGN.md); for the working
agreement (commands, verification, git) see [`../AGENTS.md`](../AGENTS.md).

## Stack

Vite 7 + React 19 + TypeScript + Tailwind CSS v4 + Radix primitives, with a
Node/Fastify API over SQLite. The app is single-user and local: it loads the
workspace from `GET /api/bootstrap`, and every edit is a request whose response
returns the new bootstrap. Router is `HashRouter` (`#/transactions`,
`#/plan?tab=…`).

## Layout

```
src/
  components/
    ui/          component library (Radix + cva + cn)
    charts/      hand-built SVG charts
    ...          page chrome: TopNav, PageHeader, ActionMenu, Toast, …
  pages/         one file per screen; Plan hosts three sections
  lib/           pure helpers: calc, format, plan, icons, useFormat
  data/defaults.ts frontend fallback settings (the server owns the data)
  store.tsx      context store, actions, persistence
server/          Fastify API + SQLite (see the server section)
scripts/         dev runner (API + Vite with the right DB_PATH)
data/            local SQLite files (gitignored)
  styles.css     design tokens only (+ base resets, keyframes)
  index.css      Tailwind entry: layers, @theme mapping, custom variants
```

## Styling pipeline

- `index.css` declares `@layer theme, base, legacy, components, utilities` and
  imports `styles.css` into `legacy`. The order is load-bearing: legacy resets
  (e.g. `button { color: inherit }`) must override preflight but lose to
  utilities. Do not unlayer the import.
- `@theme inline` maps Tailwind utilities onto the CSS variables in
  `styles.css`, so `bg-card`, `text-muted-foreground`, `border-border`,
  `text-income` etc. follow the light/dark tokens automatically.
- `@custom-variant dark` is bound to `[data-theme='dark']` (set by the Settings
  theme picker), not the OS preference.
- `@custom-variant hover (&:hover)` removes Tailwind's `@media (hover: hover)`
  gate so hover behaviour is deterministic (and testable headlessly).
- `styles.css` holds tokens only. Never add component CSS there.

## Server (phase 1, additive)

Reads and writes both go through the API. Each mutation returns the full
workspace, so the client replaces state with the server's version instead of
duplicating balance logic.

- `server/` is a Fastify app on Node with the built-in `node:sqlite` driver.
  `GET /api/bootstrap` returns the workspace in the frontend's `AppState`
  shape, so switching the read path is a transport change.
- Amounts are stored as **minor units** and leave the API as major units.
  Account balances are derived (`opening_balance_minor` + the transactions),
  not mutated.
- Transactions carry an optional receipt: an uploaded image stored as a
  compressed data URL (`receipt_image`) or a manual item list stored as JSON
  with item prices in minor units (`receipt_items_json`). Both are omitted from
  the bootstrap when empty, and both round-trip through import/export.
- Databases live in `data/` (gitignored): `finance.db` for `npm run dev`,
  `demo.db` for `dev:demo`, `empty.db` for `dev:empty`. `DB_PATH` overrides.
- Migrations are SQL files in `server/migrations/`. Every install also gets
  reference rows (currencies, categories, default settings) from
  `server/reference.ts`; the demo workspace comes from `server/seed-demo.ts`
  and is dated relative to today.
- Vite proxies `/api` to `:9091` (`strictPort`, so it never silently moves
  off 9090). In production Fastify serves `dist/` too, which is what `fdb`
  runs.
- `bin/fdb.mjs` resolves the repo from its own path, picks the DB file from
  `--demo` / `--empty` / `--db`, starts the built server and opens the
  browser. `scripts/setup.mjs` runs `npm ci`, build, migrate and `npm link`,
  falling back to a `~/.local/bin/fdb` shim when the npm prefix is not
  writable; `unsetup` removes it. Tests run with `npm test`.

## State and data

- `AppProvider` in `store.tsx` exposes state plus actions through `useApp()`.
  Components read state and call actions; they never mutate state directly.
- `AppProvider` fetches the workspace once on mount (`lib/api.ts`), keeps it in
  state, and shows a boot screen until it arrives (with a retry on failure).
  Mutations call the API and replace state with the returned bootstrap. Settings
  patches are optimistic and debounced, so typing a name does not fire a request
  per key. Import, export and reset are server endpoints; import backs the
  opening balances out of the transactions so a round-trip keeps balances. `normalizeState()` fills settings defaults and keeps the currency
  registry complete, so an older export imports cleanly. **Adding a settings
  field stays backwards compatible** — add it to `types.ts`, `data/defaults.ts` and
  the server defaults.
- Browser storage holds only two cosmetic hints: `finance-theme` (pre-paint theme)
  and `finance-dismissed-notices` (cleared notifications). The old
  `finance-state-v1` key is ignored. Notifications are derived from workspace
  data — budgets at 85%+ and goals past 70% — with ids bucketed so a meaningful
  change raises a fresh one.
- The workspace has **one currency** (`settings.currency`). Amounts are stored
  and summed as-is — there is no conversion layer, FX rate or secondary
  currency. All derived numbers live in `lib/calc.ts`; formatting in
  `lib/format.ts` and the `useFormat()` hook.
- Analytics are computed from the transactions: `monthlySeries()` builds the
  month buckets, the dashboard balance trend is backed out of the current
  total, and `TODAY`/`CURRENT_MONTH` are the real clock. There are no seeded
  chart series any more.
- `Currency` is a string and `state.currencies` holds `{ code, name, symbol? }`
  definitions. Seeded with USD and EUR; the Custom… entry in `CurrencySelect`
  adds more. Formatting uses the symbol, or the code when the symbol is blank,
  so non-ISO codes work. `normalizeState()` keeps the chosen currency in the
  registry when an older workspace is loaded or imported, and migrates the old
  `primaryCurrency` setting.
- `updateSettings(patch)` is the single path for preference changes, so
  persistence, theme handling and greetings stay in sync automatically.

## Routing

- Hash router; `App.tsx` maps paths inside `AppShell` (which renders `TopNav`
  and the modal/search/toast outlets).
- `/plan?tab=budgets|savings|categories` is a folded page: `Plan.tsx` renders one
  of three section components based on the query param, and the `TopNav`
  "Plan /Section" switcher drives it. `/budgets`, `/savings`, `/categories`
  redirect into the matching tab.
- Adding a page means: a route in `App.tsx`, a nav entry in `TopNav.tsx`, and a
  `SearchDialog` page entry (the command palette's page list is static).

## Components

- `src/components/ui` is the only place for primitives. `index.ts` is the public
  barrel; pages import from `@/components/ui`.
- Radix is used wherever a native widget can't be themed: Select (listbox),
  DatePicker (popover + calendar), Dialog, DropdownMenu (ActionMenu), Popover.
  Native `<select>` and `<input type="date">` popups are OS-drawn and must not be
  reintroduced.
- `Modal` keeps a stable API: `open`, `onClose`, `title`, `description`,
  `footer`, `size`; focus starts at `[data-autofocus]`; footer submit buttons
  target their form with `form="…-form"`.
- Every interactive control needs an accessible name (`aria-label` when there is
  no visible label) and keyboard behaviour (Radix provides focus management).
- Currency pickers use `CurrencySelect`, never a hard-coded option list; it
  carries the Custom… dialog that writes a new definition to the store.
- Empty states use `EmptyState`; confirmations use `ConfirmDialog`; row actions
  use `ActionMenu`.
- Charts are custom SVG. They receive formatters (`formatValue`,
  `tooltipFormat`) rather than reading the store, and animate their entrance on
  mount behind `prefers-reduced-motion` (lines draw with `pathLength={1}`,
  bars grow, the donut unrolls via a rAF sweep).

## Gotchas that cost debugging time

1. **`tailwind-merge` drops conflicting classes.** `cn('text-sm', 'leading-1.5')`
   keeps only the last, and `leading-[0.9]` can be swallowed when a `text-[…]`
   follows. Test `twMerge` directly when a utility silently does nothing; use the
   arbitrary-property form (`[line-height:0.9]`) when you need both.
2. **Variant specificity is uneven.** `first:pl-1.5` (`:first-child`) beats
   `min-[1181px]:pl-[42px]`. Keep edge padding out of shared classes when a
   responsive override must win.
3. **Never put `text-left` in a shared class and then add `text-right`**: merge
   order decides, and headers can end up misaligned with their cells.
4. **`@media (hover: hover)`** gates `hover:`/`group-hover:` unless the custom
   variant is in place; headless captures otherwise report hover styles as
   absent.
5. **Hover tint must live on cells, not `<tr>`**: a table row cannot clip to a
   border radius, so rounded row highlights need the background on the cells.
