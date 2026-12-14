# Personal finance dashboard

A calm, modern personal finance workspace built as a frontend prototype.

The app uses a near-white and near-black monochrome interface, generous spacing,
rounded surfaces, and color only where it carries financial meaning. Instrument Sans
handles the interface; Instrument Serif is reserved for page titles and prominent
figures. There is no authentication or bank connection. The frontend loads the
workspace from a local Fastify + SQLite API, and every edit is persisted there.
See `docs/ARCHITECTURE.md`.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:9090`; the API runs on `:9091`. `npm run dev:demo` starts
on a freshly seeded demo database, `npm run dev:empty` on reference data only.

## Install as a command

```bash
npm run setup    # install, build, migrate, link `fdb`
fdb              # serve the built app on http://localhost:9090
```

`fdb --demo` reseeds `data/demo.db` first, `fdb --empty` starts on reference
data, and `fdb --port 9095 --no-open` covers the rest. `npm run unsetup`
removes the command; `data/` stays.

```bash
npm run build
npm run preview
```

## Pages

- **Dashboard** — summary cards, income/expense trend, category donut, recent transactions, budget progress, savings goals.
- **Transactions** — search, filters, pagination, add/edit/delete, transfers.
- **Plan** — Budgets (monthly selector, category limits, progress, warnings), Savings (goal cards, progress, target dates, add money), and Categories (expense/income groups, icons, colours, guarded deletion). The nav's Plan /Budgets switcher selects the section; the URL stays `/plan?tab=…` and the old `/budgets`, `/savings`, `/categories` URLs redirect to it.
- **Analytics** — income vs expenses, category breakdown, spending pace, heatmap, monthly summary.
- **Accounts** — Cash, Chase, Bank of America, Binance, transfer flow, account management.
- **Settings** — the workspace currency (add a custom currency with a name, abbreviation and optional symbol), theme, formats, preferences, notifications, JSON import/export, demo reset.

The workspace lives in SQLite (`data/finance.db`). `npm run dev:demo` seeds a
demo workspace relative to today; **Settings → Data → Reset demo data** rebuilds
it, and export/import move a workspace as JSON.

## Technical notes

Vite, React, TypeScript, React Router (hash routing), and Lucide icons. Charts are custom
SVG components. Styling lives in a single token-driven stylesheet at `src/styles.css`,
now layered under Tailwind CSS v4 utilities (see below).

## Docs

- `docs/DESIGN.md` — the visual language: type voices, colour tokens and when
  colour is allowed, radius/shadow/spacing scales, motion, component styling
  conventions and dark-mode rules.
- `docs/ARCHITECTURE.md` — stack, module layout, styling pipeline, state and
  persistence, routing, component APIs and known gotchas.
- `AGENTS.md` — commands, workflow, verification and commit rules for agents.

## Component library & Tailwind

Tailwind CSS v4 (via `@tailwindcss/vite`) is set up in `src/index.css`, with theme utilities
mapped onto the existing `styles.css` variables — so `bg-background`, `text-muted-foreground`,
`bg-income`, etc. follow the app's light/dark tokens, and `dark:` follows `[data-theme]`.
The legacy stylesheet is imported into a `legacy` cascade layer (`theme < base < legacy <
components < utilities`): it still overrides Tailwind's preflight, while utilities win over
legacy element resets in new code — existing screens are unchanged.

New shadcn-style components live in `src/components/ui/` (Button, Card, Input, Textarea,
Badge, Label — Radix + `cva`, merged with `cn()` from `src/lib/utils.ts`; `@/` aliases
`src/`). Live examples are at `#/components`. The shadcn CLI is configured in
`components.json` for adding more. The old component set was renamed to
`src/components/legacy-ui.tsx` so `@/components/ui` resolves to the new library.

### Migration plan (incremental, no big-bang rewrite)

1. Port one legacy component at a time into `src/components/ui/`, keeping its
   props/behaviour identical. Done: Button, Card, Input, Textarea, Badge, Label,
   Segmented, Progress, Select, Switch, Field, EmptyState, Modal/ConfirmDialog
   (Radix Dialog), plus `ActionMenu` rebuilt on Radix DropdownMenu.
2. Swap its call sites screen-by-screen, verifying each page visually in light and dark.
   **Everything is migrated**: all pages (Dashboard, Transactions, Budgets, Savings,
   Analytics, Accounts, Categories, Settings), all six form modals, the search dialog,
   toast, notifications panel, and the chart internals (`LineChart`, `BarChart`,
   `Heatmap`, `BalanceTrend`, `DonutChart`) are Tailwind using the `ui/` library.
   `legacy-ui.tsx` has been deleted.
3. Delete the legacy component and its CSS from `legacy-ui.tsx` / `styles.css` once no
   screen uses it; move layout-specific CSS into the page component as utilities.
   `styles.css` went from 9,702 lines to ~540: design tokens (`:root` variables),
   base resets/scrollbars, and a few keyframes. Chart/tooltip animations live in
   `src/index.css` (`tip-in`, `tip-text`, `pop-in`, `toast-in`).
