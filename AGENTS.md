# AGENTS.md

Working agreement for this repository: commands, workflow, verification and
commit hygiene.

Read these alongside it:

- [`docs/DESIGN.md`](docs/DESIGN.md) — the visual language (tokens, radius,
  type, spacing, motion, component styling rules).
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — how the code is structured
  (stack, modules, state/persistence, routing, component APIs, gotchas).

Keep this file current when a workflow rule changes.

## Commands

```bash
npm run dev        # API on :9091 + Vite on :9090 (data/finance.db)
npm run dev:demo   # same, on data/demo.db reset + seeded relative to today
npm run dev:empty  # same, on data/empty.db (reference rows only)
npm run dev:web    # Vite alone
npm run dev:api    # API alone
npm run db:reset   # wipe $DB_PATH and re-migrate
npm run db:seed    # demo seed into $DB_PATH
npm run test       # API integration tests (in-memory SQLite)
npm run build      # tsc -b && tsc -p tsconfig.server.json && vite build
npm run preview    # production preview on 9090
npm run lint       # eslint .
npm run typecheck  # tsc -b && tsc -p tsconfig.server.json
npm run format     # prettier --write .
npm run setup      # install, build, migrate, link the fdb command
npm run unsetup    # remove the fdb link
```

Once set up, `fdb` serves the built app + API on 9090 from any
directory (`--demo`, `--empty`, `--port`, `--host`, `--no-open`).

Required before calling work done: `npm run build`, `npm run lint`,
`npm run format:check`. A pre-existing `exhaustive-deps` warning in
`TransactionModal` is known and intentional.

**The dev server runs on 9090.** If a change "doesn't show up", the long-running
server is serving a stale module graph. Restart it rather than debugging the
code:

```bash
pkill -f 'finance-dashboard/node_modules/.bin/vite'; npm run dev
```

## Working style

- Make the smallest coherent change; no big-bang rewrites. Migrate or refactor
  incrementally and verify each step.
- Prefer the existing pattern over a new one. When something looks like a
  sibling of an existing component, copy its structure and only change what is
  genuinely different.
- Keep the working tree clean and the docs (`DESIGN.md`, `ARCHITECTURE.md`) in
  sync with the code when a rule or structure changes.
- Ask before destructive actions (deleting components, resetting data).

## Verifying UI changes

Eyeballing a screenshot is not enough — measure.

- Drive a real browser over CDP to open menus, hover rows and read computed
  styles and bounding boxes:

  ```bash
  chromium --headless=new --no-sandbox --remote-debugging-port=9223 about:blank
  ```

- Use `Emulation.setEmulatedMedia` with `hover: hover` and `pointer: fine` when
  checking hover states.
- Prefer DOM measurements and pixel scans over impressions. Cover 1440px and
  390px, light **and** dark, plus hover/active states where relevant.
- Clean up: stop preview servers and the debug browser when finished.

## Git

- No commits unless asked; when asked, one logical change per commit.
- **Use Conventional Commits**: `type(scope): summary` — lowercase type,
  imperative summary, no trailing period, subject under ~72 characters.
  Types: `feat`, `fix`, `refactor`, `style`, `perf`, `docs`, `test`, `build`,
  `ci`, `chore`. Scope is optional and names the area (`ui`, `plan`, `chart`,
  `tokens`, `docs`).
- Body explains what changed and why (the constraint or bug that motivated it),
  as short bullet points when there is more than one point; `!` after the type
  or scope marks a breaking change.
- Example:

  ```
  fix(transactions): align the table header with its cells

  The shared th class carried text-left, which tailwind-merge kept over the
  right-aligned Amount header.
  ```

- Leave the tree clean before handing back.

## Do not

- Add component CSS to `styles.css`; new styling is Tailwind utilities.
- Introduce a chart library, a second icon set, or another toast/modal system.
- Use native `<select>` / `<input type="date">` popups — they cannot be themed.
- Invent a radius, shadow, colour, weight or size outside the documented scales
  (see `DESIGN.md`).
- Reformat `styles.css` (it is in `.prettierignore` deliberately).
