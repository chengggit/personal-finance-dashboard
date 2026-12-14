# Personal finance dashboard

A calm, single-user finance workspace: a dashboard, transactions, budgets,
savings goals, accounts and analytics in one place. The interface is monochrome
— Instrument Sans for everything functional, Instrument Serif for titles and
figures — with colour used only where it carries financial meaning.

Everything runs on your machine. A local Fastify + SQLite API serves the app and
stores the workspace in `data/`; there is no account, no bank connection and no
cloud.

## Features

- **Dashboard** — total balance, income and expenses, savings rate, spending
  trend, category breakdown, recent transactions, budget progress and a savings
  goals strip.
- **Transactions** — search, filter, paginate, add, edit, delete and move money
  between accounts. Transfers update both sides.
- **Plan** — monthly budgets with caps and warnings, savings goals with targets
  and entries, and the expense/income category list.
- **Analytics** — income vs expenses, category breakdown, spending pace, a daily
  spending calendar and a monthly summary, all computed from your transactions.
- **Accounts** — cash, bank, investment and crypto balances, plus transfers.
- **Settings** — the workspace currency (including custom currencies with a name,
  abbreviation and optional symbol), theme, formats, preferences, notifications
  and JSON import/export.

The app uses one currency per workspace. Accounts and transactions do not carry
their own currency, so totals always add up.

## Getting started

You need **Node 24 or newer**.

### Install it as a command

```bash
npm run setup     # install, build, prepare the database, link `fdb`
fdb               # serve the app at http://localhost:9090
```

`fdb` works from any directory. A few useful flags:

```bash
fdb --demo        # freshly seeded demo workspace
fdb --empty       # reference data only (currencies, categories, defaults)
fdb --port 9095   # another port
fdb --no-open     # don't open the browser
```

Remove the command with `npm run unsetup`; your `data/` folder is untouched.
The three databases live in `data/`: `finance.db` for normal use, `demo.db` and
`empty.db` for the sandbox modes.

### Work on the code

```bash
npm ci
npm run dev       # Vite on :9090 + API on :9091
```

`npm run dev` uses `data/finance.db` and starts empty on a fresh install. Use
`npm run dev:demo` to run against a demo workspace dated relative to today, or
`npm run dev:empty` to check the empty states. **Settings → Reset demo data** is
only shown in dev builds.

| Command                        | What it does                                 |
| ------------------------------ | -------------------------------------------- |
| `npm run dev`                  | Vite + API, with hot reload                  |
| `npm run dev:demo`             | Same, on a freshly seeded `data/demo.db`     |
| `npm run dev:empty`            | Same, on `data/empty.db`                     |
| `npm test`                     | API integration tests (in-memory SQLite)     |
| `npm run build`                | Typecheck the app + server and build `dist/` |
| `npm run lint`                 | ESLint                                       |
| `npm run format:check`         | Prettier check (`npm run format` writes)     |
| `npm run db:reset` / `db:seed` | Reset or seed `$DB_PATH` from the CLI        |

Everything is TypeScript: Vite, React and Tailwind on the client; Fastify and
Node's built-in `node:sqlite` on the server. Amounts are stored as integer minor
units and account balances are derived from transactions.

To check the production bundle, build it and serve it the same way `fdb` does:

```bash
npm run build
node bin/fdb.mjs --port 9095 --no-open
```

`npm run preview` alone is not enough — the preview server has no `/api` proxy,
so the app cannot load its workspace.

## Docs

- [`docs/DESIGN.md`](docs/DESIGN.md) — the visual language: type voices, colour
  tokens, radius/shadow/spacing scales, motion and component rules.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — stack, module layout, data
  flow, API, persistence and known gotchas.
- [`AGENTS.md`](AGENTS.md) — commands, verification loop and commit conventions
  for agents working in the repo.
