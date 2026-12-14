# Dawarly UI/UX design system

Status: tokens, theme, primitives and shell **implemented**; page redesigns **in progress**
(see Backend/spec/platform/IMPLEMENTATION_ROADMAP.md, Phase 1).

## 1. Direction

Trust, clarity and operational speed. A deep harbour blue for the brand, an
amber accent used sparingly, quiet neutral surfaces, and type that does the
work instead of decoration. Information-dense in the dashboards, generous on
the buyer's phone. No gradients except the sign-in/landing hero backdrop, no
glass, shadows only for elevation (menus, dialogs).

## 2. Tokens (`src/app/globals.css`, the only file with raw values)

| Group | Tokens |
| --- | --- |
| Brand | `brand`, `brand-hover`, `brand-fg`, `brand-soft`, `accent`, `accent-soft` |
| Surfaces | `bg` (page), `surface`, `surface-muted`, `surface-raised` (menus, dialogs), `sidebar`, `overlay` |
| Lines | `border`, `border-strong` |
| Text | `fg` (primary), `fg-muted` (secondary), `fg-subtle` (hints, icons) |
| Status | `success`/`warning`/`danger`/`info`, each with a `-soft` fill |
| Focus | `focus` (2 px outline) |
| Radius | `xs 4`, `sm 6`, `md 8` (controls), `lg 12` (cards), `xl 16`, `full` |
| Elevation | `shadow-xs/sm/md/lg` (deeper in dark) |
| Motion | `--duration-fast 120ms`, `--duration-base 180ms`, `--duration-slow 320ms`, `ease-standard`, `ease-out`; all disabled by `prefers-reduced-motion` |
| Layers | `--z-sticky 20`, `--z-sidebar 30`, `--z-topbar 40`, `--z-dropdown 50`, `--z-overlay 60`, `--z-dialog 70`, `--z-toast 80`, `--z-tooltip 90` |
| Shell | `--sidebar-width 256px`, `--sidebar-width-collapsed 68px`, `--topbar-height 60px`, `--container-max 1200px`, `--container-wide 1440px` |

Dark theme: the same variables under `:root[data-theme="dark"]` (deep
blue-grey, never pure black; lighter brand for contrast). `public/theme.js`
applies the saved choice (cookie `dawarly_theme`: light/dark/system) before
the first paint.

## 3. Typography

IBM Plex Sans Arabic for both scripts (one family, consistent weights),
IBM Plex Mono for codes. Scale: xs 12, sm 14, base 16, lg 18, xl 21, 2xl 26, 3xl 34, 4xl 44,
each with an Arabic-friendly line height. Weights 400/500/600/700. Page titles
2xl semibold in the app (never giant headings in dashboards); 3xl–4xl only on
the landing page. Numbers: `tabular` class in tables and totals; money via
`<Money>` (always left-to-right inside RTL text).

## 4. Components (`src/components/ui`)

Button (primary, secondary, ghost, subtle, danger; sm/md/lg; 44 px on touch,
36 px sm with a mouse), ButtonLink, IconButton (label + tooltip), Input,
PasswordField, Select, Textarea, RadioGroup, Checkbox, Badge (tones, status dot),
Alert, Card, Section (titled card), PageHeader + Breadcrumbs, LinkTabs,
DataTable (table on desktop, cards on phones), StatCard, Avatar, EmptyState,
Skeleton (shimmer), Spinner, Tooltip, DropdownMenu (+ items, radio items,
separators, labels), Dialog (+ drawer variant), ConfirmDialog, ToastProvider/useToast.

Behaviour rules: menus follow the WAI-ARIA menu-button pattern; dialogs use the
native `<dialog>` (focus trap, Escape, inert page); tooltips explain, never
repeat a visible label; every icon-only control has a name; status is never
colour alone.

## 5. Shell

Signed-in pages: sidebar (grouped, icons, active marks, tooltips, collapses to
an icon rail, preference in the `dawarly_sidebar` cookie) and a top bar
(active vehicle, notifications, appearance, language, account menu). Phones:
the sidebar becomes a drawer. Public pages: the storefront header.
Navigation shows only what the person may use; the API checks again.

## 6. Language and direction

Arabic default, English complete; the language is a cookie, never in the
URL. Logical properties only (`ms/me/ps/pe/start/end`), enforced by a test;
direction-implying icons use `flip-rtl`.

## 7. Page pattern

PageHeader (breadcrumbs when nested, one h1, one-line description, actions at
the reading end) → content in Sections or a DataTable → empty state with one
next step → toasts for completed actions, inline alerts for problems that
need attention, confirm dialogs for destructive or sensitive actions.
