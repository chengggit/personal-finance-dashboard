# Component library (Tailwind)

shadcn-style components built on Tailwind CSS v4 + Radix + `class-variance-authority`.
These live alongside — not instead of — the legacy components in `src/components/legacy-ui.tsx`
(the old `ui.tsx`, renamed so `@/components/ui` resolves to this folder) and the token
stylesheet in `src/styles.css`. Migrate screen-by-screen; do not do a
big-bang rewrite (see repo README → Migration plan).

## Usage

```tsx
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Badge,
} from '@/components/ui'
```

- Tokens come from `src/index.css` (`@theme inline`), which maps Tailwind colour
  utilities (`bg-background`, `text-muted-foreground`, `border-border`, `bg-income`, …)
  onto the existing `./styles.css` CSS variables. Light/dark follows the app's
  `[data-theme]` attribute — the `dark:` variant is bound to it in `index.css`.
- Merge extra classes with `cn()` from `@/lib/utils` (clsx + tailwind-merge).
- Add more components with the shadcn CLI (`npx shadcn@latest add dialog`) — it is
  configured via `components.json` at the repo root, or copy them into this folder
  following the existing files' patterns.

## Available

| Component                                          | Notes                                                                                          |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `Button`                                           | variants: default / outline / secondary / ghost / destructive / link; `asChild` via Radix Slot |
| `Card` (+ Header/Title/Description/Content/Footer) | uses `--shadow-card` token                                                                     |
| `Input`, `Textarea`                                | plain elements styled with tokens                                                              |
| `Badge`                                            | incl. `income` / `expense` finance variants                                                    |
| `Label`                                            | Radix label primitive                                                                          |
| `Segmented`                                        | options/value/onChange API, plus `size="compact"`                                              |
| `Progress`                                         | fraction value (0–1), tones incl. `ink`                                                        |
| `Select`                                           | Radix listbox with a styled menu (native popups can't be themed); same options/onChange API    |
| `Switch`                                           | role="switch" toggle, legacy `.switch` metrics                                                 |
| `Field`                                            | label + control + hint/error wrapper                                                           |
| `EmptyState`                                       | icon/title/description/action, plus `compact`                                                  |
| `Modal`, `ConfirmDialog`                           | Radix Dialog, legacy modal metrics (bottom sheet on mobile)                                    |

## Not yet migrated

Nothing — the migration is complete. `Modal`/`ConfirmDialog` live in `dialog.tsx`
(Radix Dialog, same props as the legacy modal, `[data-autofocus]` still honoured);
`ActionMenu` in `../ActionMenu.tsx` is rebuilt on Radix DropdownMenu with the same
props. `legacy-ui.tsx` has been deleted and `styles.css` is down to design tokens
plus base resets.

Live examples: the `#/components` route (`src/pages/ComponentShowcase.tsx`).
