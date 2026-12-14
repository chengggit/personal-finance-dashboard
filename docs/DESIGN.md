# Design system

How this app should look, feel, and be built. Read this before adding a page or
component so new work lands in the same language instead of drifting.

The short version: **monochrome by default, colour only where it carries
financial meaning; one radius scale; two shadows; two type voices.**

---

## 1. Foundations

### Type

Two voices, never mixed within a block:

- **Instrument Serif** — page titles (`h1`), display figures (hero balance,
  card totals, stat values, donut centre, date-greeting headline). Always
  400 with tight tracking (`-0.018em` to `-0.045em`).
- **Instrument Sans** — everything functional: labels, table cells, buttons,
  navigation, helper text.

**Weights come from the standard ramp only: 400 / 500 / 600 / 700 / 800.**
No arbitrary in-between values. **600 is reserved for card, panel and dialog
titles** — everything inside a card that wants emphasis uses 500.

| Weight | Tailwind        | Use                                                          |
| ------ | --------------- | ------------------------------------------------------------ |
| 400    | `font-normal`   | Body copy, table cells, meta text, **all serif figures**     |
| 500    | `font-medium`   | Labels, buttons, table headers, amounts, values, badges, nav |
| 600    | `font-semibold` | Card titles, panel headers, dialog titles only               |

**Sizes are even pixels only** — no 11px, 13px or 15px, and no fractions:

| Step         | Use                                                      |
| ------------ | -------------------------------------------------------- |
| 10px         | Micro labels, weekday headers, heatmap cells             |
| 12px         | Helper text, meta, badges, secondary lines, chart labels |
| 14px         | Body: table cells, settings rows, descriptions           |
| 16px         | Card titles, table headers, emphasised body              |
| 20 / 24      | Dialog titles / mobile page titles                       |
| 28 / 32      | Stat and card figures (serif)                            |
| 40 / 44 / 48 | Donut centre, tablet and desktop page titles             |
| 52 / 56      | Hero balance (serif)                                     |

Secondary text is always `text-muted-foreground`; tertiary/faint is
`text-faint`. Never use pure grey hex values inline.

### Colour

All colour comes from tokens in `src/styles.css` (`:root` + `[data-theme='dark']`),
exposed to Tailwind as utilities in `src/index.css` (`@theme inline`):

| Token group   | Tokens                                              | Tailwind                                                               |
| ------------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| Surfaces      | `--bg`, `--surface`, `--surface-2`, `--surface-3`   | `bg-background`, `bg-card`, `bg-muted`                                 |
| Ink           | `--ink`, `--ink-2`, `--muted`, `--faint`            | `text-foreground`, `text-ink-2`, `text-muted-foreground`, `text-faint` |
| Lines         | `--line`, `--line-strong`                           | `border-border`, `hover:border-faint`                                  |
| Semantic      | `--income`, `--expense`, `--warning`, `--danger`    | `text-income`, `text-expense`, `text-warning`                          |
| Charts        | `--chart-income`, `--chart-expense`, `--chart-grid` | used via inline `var()`                                                |
| Heatmap       | `--heat-0` … `--heat-4`                             | inline `var(--heat-N)`                                                 |
| Hero (scoped) | `--hero-*` set on the hero section                  | inline `var(--hero-*)`                                                 |

Rules:

- **Never hard-code a colour** in a component. If a colour is missing, add a
  token to both `:root` and `[data-theme='dark']`.
- Semantic colour is a sentence, not decoration: green = money in,
  red = money out, amber = approaching a limit. A component that merely
  navigates or groups should stay monochrome.
- Charts are **monochrome** (`--chart-income` ink, `--chart-expense` grey).
  Category-derived colours only appear in the donut/category lists.
- The hero panel **inverts**: black in light theme, white in dark theme. Its
  internal colours use `--hero-*` variables so contrast survives the flip
  (e.g. `--hero-positive` is bright on dark, dark on white).

### Radius

One scale, chosen by role — don't invent values between steps:

| Radius  | Use                                                                     |
| ------- | ----------------------------------------------------------------------- |
| 6–7px   | Inline marks: icon chips, heatmap cells, day buttons                    |
| 9–11px  | Small controls: icon buttons, calendar days, menu items                 |
| 10–12px | Inputs, selects, segmented controls, table row hover, buttons-in-panels |
| 14px    | Popovers: select menus, date picker, chart tooltips                     |
| 16px    | Floating panels: plan switcher, date popover                            |
| 18px    | Notification panel                                                      |
| 20px    | Cards (the default surface)                                             |
| 28px    | Hero panel only                                                         |
| full    | Buttons, nav pills, badges, progress bars, avatar-less chips            |

`--r-sm/md/lg/xl` (10/12/18/24) exist for legacy reasons; components in
`src/components/ui` use the literal scale above.

### Elevation

Two shadows, two jobs — do not add a third:

- `--shadow-card` — resting surfaces (cards). Nearly invisible; a hairline of
  depth.
- `--shadow-pop` — anything floating above the page: popovers, dropdown
  menus, tooltips, notification panel.
- `--shadow-modal` — the modal dialog only.

### Borders

1px, `--line` by default. `--line-strong` marks interactive edges (inputs,
secondary buttons). Hover thickens/changes the border rather than adding a
shadow.

**A rule marks the header boundary, never a row boundary.** Dividers appear
only between a section header and its body — card and group headers, dialog
header and footer rules, chart-card and table footers, the stat strip. Rows
inside a body are separated by spacing alone; never add per-row lines.

Every rule is **inset to the content padding of its container**, never edge to
edge. Implement them as a `before:`/`after:` pseudo-element positioned at the
padding edges (`after:right-6 after:left-6` in a card, `after:right-[18px]/[26px]`
in a dialog) rather than a `border-*` on the box, which would span the full
width.

### Spacing rhythm

- Card padding: `24px` on small screens, `32px` from `min-[761px]` (Tailwind:
  `px-6 … min-[761px]:px-8`).
- Card sections: header `pt-6/8`, body `pt-4/6 pb-6/8`, footer `pt-[18px] pb-6/8`
  with a top divider inset to the padding.
- Page container: `max-w-[1500px]`, gutters `18px → 30px → 36px`, top padding
  `18px → 28px → 30px`.
- Gaps between cards: `18px` mobile, `24px` desktop.
- Row heights: table rows ~60–70px, settings rows `py-4 / py-5`, calendar
  cells fill their row.

### Motion

- State transitions (hover, colour, opacity): **130–180ms ease**.
- Things that travel (tooltips between points, highlight bars): **240ms ease-out**.
- Entrances: `pop-in` (modals, popovers), `toast-in`, `tip-in` + `tip-text`
  (tooltip appear/change) — defined in `src/index.css`.
- **Charts draw themselves on mount** (i.e. on page switch): lines use
  `pathLength={1}` with the `chart-line-draw` dash sweep, area fills use
  `chart-area-in`, bars grow from the baseline (`chart-bar-grow`, staggered),
  the donut unrolls as a single continuous arc (a drawing head moves around
  the ring and slices appear as it passes, like Recharts' pie), and heatmap
  cells fade with a small stagger.
- All of the above sit behind `prefers-reduced-motion: no-preference` /
  a `matchMedia` check; nothing loops, bounces, or draws attention to itself.

---

## 2. Components

Everything lives in `src/components/ui` (Radix + `cva` + `cn()`). Shared page
chrome lives in `src/components` (`PageHeader`, `TopNav`, `ActionMenu`,
`NotificationsButton`, charts).

- **Button** — **always a pill** (`rounded-full` from `buttonVariants`; never
  override the radius per instance, and in-card actions like "Add" or "Entry"
  are pills too). Default `h-9`; page-header actions use `h-10 px-4
text-[13px] font-semibold`; small in-card actions use `h-[34px] px-3.5
text-xs`. Variants: default (ink), outline, secondary, ghost, destructive.
- **Input / Textarea / Select / DatePicker** — interactive edge `--line-strong`,
  radius 12px, focus = ink border + 3px `--surface-3` ring. Select and
  DatePicker are custom (Radix) because native popups can't be themed; menus
  are capped at 8 rows and never clip mid-item.
- **Card** — 20px radius, 1px `--line`, `--shadow-card`. Title 16px/620,
  subtitle 14px muted.
- **Badge** — pill; semantic variants only when the badge states a status.
- **Segmented / Progress / Switch / Field / EmptyState** — see
  `src/components/ui/README.md`.
- **Modal / ConfirmDialog** — Radix Dialog, 620/680/470px max widths, 24px
  radius, bottom sheet below 761px, `[data-autofocus]` honoured.
- **ActionMenu** — Radix DropdownMenu; trigger is a 30–34px icon button.
- **Notifications** — bell in the top bar; panel 370px, rounded 18px.
- **PageHeader** — serif `h1`, muted subtitle, pill search trigger, page
  actions; dashboard variant adds the uppercase tracked eyebrow.

### Tables (used on Dashboard, Transactions, Analytics)

```
header:  15px semibold, text-ink-2, no background
cells:   14px; secondary columns text-muted-foreground
dividers: header rule only — no per-row lines
row hover: background on the cells (not the <tr>, which can't clip a radius),
          first/last cell rounded 10px, ends inset 12px from the card padding
actions: hover-revealed ⋯ stays visible at 60% opacity so the gutter reads
         intentional
footer:  14px muted, divider inset to padding
```

Number columns are right-aligned and `tabular-nums`; headers align with the
cell content they describe (the Description header is indented past the row
icon).

### Charts

- Hand-built SVG, `--chart-*` tokens, serif only for the big centre figure.
- Monochrome lines/bars; category colours only in category-specific views.
- Hover: guide line + dots that glide (240ms), tooltip card with a mono
  uppercase label and one row per series; dot has no stroke ring (it sits on
  the line, not punched out of it).
- Donut: 232px, 20px stroke, gaps between segments, centre figure 38px serif,
  non-active segments fade to 20% on hover.
- Calendars reserve a stable height across months: rows flex to the shared
  card height instead of adding/removing a row.

---

## 3. Layout & navigation

- Top navigation only (no sidebar): frosted pill bar, `Overview · Analytics ·
Plan /Section ⌄ · Transactions · Accounts`, with search, notifications and
  settings on the right.
- Plan is a **section switcher** (`/plan?tab=budgets|savings|categories`); old
  `/budgets`, `/savings`, `/categories` URLs redirect into it.
- Page structure: `PageHeader` → context row (period, counts) → cards.
- Analytics/dashboard use 2-column grids that collapse to one below
  `min-[1181px]`; cards in a row share height (`items-stretch`).

---

## 4. Dark mode

Driven by `[data-theme='dark']` on `<html>`, not the OS preference directly
(the Settings theme picker sets it). Therefore:

- Use tokens (`bg-card`, `text-muted-foreground`) so the swap is automatic.
- For inverted surfaces (hero) or scoped colours, provide both variants
  (`dark:[--hero-positive:…]`).
- Tailwind's `dark:` variant is bound to `[data-theme='dark']` in
  `src/index.css`, so `dark:` classes work as expected.

---

## 5. Verifying a change

Before calling a UI change done:

1. `npm run build` and `npm run lint` (0 errors).
2. Look at it: 1440px and 390px, light **and** dark.
3. Check hover/active states where relevant.
4. Measure when spacing is in question — prefer DOM/pixel measurements over
   eyeballing screenshots (this has caught several real bugs: `tailwind-merge`
   dropping `leading-*`, `first:` specificity beating media queries, rows
   casting stale colours).

## 6. Adding something new

Ask "which existing component is this a sibling of?" and copy its radius,
padding rhythm, border and hover behaviour, changing only what is genuinely
different. If a new colour or radius is needed, add it to the token scale
(both themes) rather than a one-off value.
