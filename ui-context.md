# Dawarly Frontend: UI Context

Design tokens and UI rules. Tokens become CSS variables in `src/app/globals.css` (unit F1) **before any feature UI is built**, and Tailwind reads them through `@theme`. Components use tokens only; a hard-coded colour, size or spacing value is a review failure.

> Status: palette "Carbon" (2026-12-23, replacing "Corniche" from 2026-12-16): graphite shell, indigo brand. Values live in `globals.css`; token names did not change, so components did not need to.

## Principles

1. **Arabic first.** Default locale `ar`, `dir="rtl"`. English is a full equal, not a translation afterthought.
2. **Phone first.** Most buyers and every rider use a phone. Design at 360 px wide, then scale up.
3. **Trust over decoration.** Clear prices, seller ratings, part condition and fitment confidence are the most important things on screen.
4. **Readable in the street.** The rider app is used outdoors: large text, high contrast, big touch targets.
5. **One system.** Every screen is built from the primitives in `src/components/ui/`.
6. **The sidebar is on every app page** (buyers, shops, admins); only the landing page and sign-in have none (Mahmoud, 2026-12-16).
7. **One brand hue.** Petrol marks actions, links, focus and the current place; nothing else wears it.

## Colour

Graphite counters and indigo ink: the receipt books parts shops write in. Light [dark] values.

| Token | Light [Dark] | Use |
| --- | --- | --- |
| `--color-brand` | `#2B3A92` indigo [`#9DAEFF`] | Primary buttons (white text 9.9:1 [graphite text]), the cart count, checked controls |
| `--color-brand-hover` / `-active` | `#24317C` / `#1E2969` [`#B5C2FF` / `#8496F5`] | Hover and pressed |
| `--color-brand-ink` | `#2B3A92` [`#B0BEFF`] | Links, active tabs and navigation text |
| `--color-brand-soft` | `#E4E8F7` [`#1E2540`] | Selected rows, "mine" messages; `brand-subtle` `#F1F3FB` is the pickup ticket stub |
| `--color-accent-bright` | `#A7B4FF` | The brand on the dark sidebar, footer and rider bar (8.3:1) |
| `--color-shell` | `#1A1F2B` graphite [`#0F1218`] | Sidebar, footer, rider bar. In dark mode the sidebar is the darkest layer, as in light mode |
| `--color-bg` | `#EEF0F4` [`#141821`] | Page |
| `--color-surface` | `#FFFFFF` [`#1B202B`] | Cards, header bar, inputs |
| `--color-border` / `-control` | `#D9DDE4` / `#868E9B` [`#2D3442` / `#6B7484`] | Dividers / form controls (3:1) |
| `--color-fg` / `-muted` | `#1A1F2B` / `#5A6170` [`#E9EBF0` / `#A3A9B5`] | Text |
| `--color-success` / `-ink` | `#2E9E4F` / `#1E7A38` | Delivered, verified, in stock (clearly apart from the indigo brand) |
| `--color-warning` / `-ink` | `#F07A16` / `#A64B00` | Pending, low stock |
| `--color-danger` / `-ink` | `#D63A3A` / `#B42828` | Errors, destructive actions (white text 4.6:1) |
| `--color-info` | `#256577` teal [`#5BB3C9`] | Neutral notices only (kept away from the indigo brand) |

Every pair meets WCAG AA; the e2e axe checks have no contrast exception. Never colour alone: pair it with a word or icon.

## Typography

| Token | Value |
| --- | --- |
| `--font-display` | Alexandria (named for the city; Arabic and Latin, variable weight): headings, prices, buttons, the brand |
| `--font-sans` | IBM Plex Sans Arabic (both scripts): reading text |
| `--font-mono` | IBM Plex Mono: part numbers (`.part-tag`) and codes only |

Scale: 12, 13, 15 (body), 17, 19, 22, 28 (page titles), 36, 48 (landing). Arabic gets roomier line heights (`:root[lang="ar"]`). Page titles bold; no tracked capitals; eyebrows only where they name a real context.

## Brand mark

`BrandMark`: a magnifier holding a hex nut on a brand-coloured tag (دوّرلي, "find it for me"), drawn with tokens. `Logo`: the mark plus "Dawarly / دورلي" in Alexandria. The earlier PNG logos stay in `public/brand` unused.

## Landing page

Hero (F14, pickup): "order online, collect at the shop", one large search, popular searches; beside it an example pickup ticket (receipt with tear line and notches, shop and branch, lines, a three-step progress, the code on the stub, "pay at the shop"). Once on load the progress fills and the shop's stamp lands (`.ticket-fill`, `.ticket-stamp`; reduced motion shows the end state). Then three rules (held for you, pay when you see it, verified shops), live categories, how it works as four numbered stops on the graphite band, live makes, "made for mechanics and car owners", shops by invitation (what the dashboard does, request form, sign in), FAQ, the graphite footer. No riders or delivery on the landing. Phones get a bottom tab bar there (app pages use the sidebar drawer).

## Spacing, radius, shadow

| Token | Value |
| --- | --- |
| `--space-1` … `--space-12` | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px |
| `--radius-xs` | 3px (part tags) |
| `--radius-sm` / `--radius-md` | 6px (controls, buttons) |
| `--radius-lg` | 10px (cards) |
| `--radius-xl` | 14px (hero panels, sign-up blocks) |
| `--radius-full` | 9999px (pills, avatars) |
| Shadows | Cards are flat on borders; only menus, dialogs and toasts float (`--elevation-md/lg`) |

Touch targets: at least 44 × 44 px (48 px in the rider app).

## Layout

| Token | Value |
| --- | --- |
| Breakpoints | `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px (Tailwind defaults) |
| `--container-max` | 1240px (landing); app pages use the full content column |
| Page gutter | 16px on phones, 24px from `md`, 32px from `lg` |

- Logical properties only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`). Direction-aware icons flip in RTL.
- Every app page: the sidebar from `md` (264px, 76px rail; current page is a lighter pill with an `accent-bright` bar), a drawer below; the header bar holds breadcrumbs, search, notifications and the account.
- Landing page: the store header (search, categories) and a bottom tab bar on phones.
- Rider app: one task per screen, primary action fixed at the bottom.

## Motion

| Token | Value |
| --- | --- |
| `--duration-fast` | 120ms |
| `--duration-base` | 200ms |
| `--duration-slow` | 360ms (decorative: nav underline, entrances) |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` |

Respect `prefers-reduced-motion`: no non-essential animation.

- In-page links scroll smoothly (`scroll-behavior: smooth` on `<html>`, with `data-scroll-behavior="smooth"` so Next.js skips it on route changes).
- Navbar links use `.nav-link`: brand colour plus an accent underline that grows from the reading start on hover and focus.
- Sign-in lives at `/login` (`/sign-in` redirects). Split screen pinned left to right in both languages: the brand showcase on the left (`.auth-backdrop`, graphite, with the lane line at its foot), the form card on the right; the brand name sits at the far left and the language switch at the far right, Arabic included (Mahmoud's request). On phones the showcase is a band above the form. No 3D or canvas.
- Sign-in form: phone and password. Show/hide is an eye icon button inside the field (`Input` `end` slot), named "Show password" / "Hide password" for screen readers. "Create an account" and "Forgot your password?" share one flow: phone, then code and a new password (8 to 128 characters).

## Implementation in `globals.css`

Sketch for F1 (Tailwind 4 `@theme` maps tokens to utilities):

```css
@import "tailwindcss";

:root {
  --color-brand: #0f3d5e;
  /* ...every token above... */
}

@theme inline {
  --color-brand: var(--color-brand);
  --color-bg: var(--color-bg);
  --font-sans: var(--font-plex-arabic), "IBM Plex Sans", system-ui, sans-serif;
  /* ... */
}
```

Check the installed Tailwind docs for the exact `@theme` syntax before writing it.

## Components (F1 primitives)

Button (primary, secondary, ghost, danger; sizes sm, md, lg; loading state), Input, Textarea, Select, Checkbox, Radio, Switch, OTP input, Phone input (+20), Badge, Card, Sheet/Drawer, Modal, Toast, Tabs, Table, Empty state, Skeleton, Pagination, Money, Rating, Condition badge, Fitment badge, Vehicle picker, Language switch.

Each primitive has component tests and appears in a simple gallery page (`/[locale]/dev/ui`, not in production builds) showing every state in Arabic and English.
