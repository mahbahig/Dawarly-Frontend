# Dawarly Frontend: UI Context

Design tokens and UI rules. Tokens become CSS variables in `src/app/globals.css` (unit F1) **before any feature UI is built**, and Tailwind reads them through `@theme`. Components use tokens only; a hard-coded colour, size or spacing value is a review failure.

> Status: the Dawarly identity "Corniche" (redesign 2026-12-16). Values live in `globals.css`; token names did not change, so components did not need to.

## Principles

1. **Arabic first.** Default locale `ar`, `dir="rtl"`. English is a full equal, not a translation afterthought.
2. **Phone first.** Most buyers and every rider use a phone. Design at 360 px wide, then scale up.
3. **Trust over decoration.** Clear prices, seller ratings, part condition and fitment confidence are the most important things on screen.
4. **Readable in the street.** The rider app is used outdoors: large text, high contrast, big touch targets.
5. **One system.** Every screen is built from the primitives in `src/components/ui/`.
6. **The sidebar is on every app page** (buyers, shops, admins); only the landing page and sign-in have none (Mahmoud, 2026-12-16).
7. **One brand hue.** Petrol marks actions, links, focus and the current place; nothing else wears it.

## Colour

Alexandria's sea against its asphalt and limestone. Light [dark] values.

| Token | Light [Dark] | Use |
| --- | --- | --- |
| `--color-brand` | `#0E6B61` petrol [`#3CC6AE` mint] | Primary buttons (white text 6.4:1 [asphalt text 8.4:1]), the cart count, checked controls |
| `--color-brand-hover` / `-active` | `#0A5A51` / `#084B44` [`#5ED6BF` / `#2BB39C`] | Hover and pressed |
| `--color-brand-ink` | `#0B6157` [`#5ED6BF`] | Links, active tabs and navigation text |
| `--color-brand-soft` | `#DDF1EC` [`#15302C`] | Selected rows, "mine" messages |
| `--color-accent-bright` | `#4FD1B8` | The brand on the dark sidebar, footer and rider bar (10:1) |
| `--color-shell` | `#1C232B` asphalt [`#0F1216`] | Sidebar, footer, rider bar. In dark mode the sidebar is the darkest layer, as in light mode |
| `--color-bg` | `#F1F2EE` limestone [`#14181D`] | Page |
| `--color-surface` | `#FFFFFF` [`#1C2128`] | Cards, header bar, inputs |
| `--color-border` / `-control` | `#DCDDD6` / `#8D939A` [`#2F363F` / `#6B737D`] | Dividers / form controls (3:1) |
| `--color-fg` / `-muted` | `#1C232B` / `#565D66` [`#ECEDE8` / `#A3A9B1`] | Text |
| `--color-success` / `-ink` | `#2E9E4F` / `#1E7A38` | Delivered, verified, in stock (yellower than petrol so the two never blur) |
| `--color-warning` / `-ink` | `#F07A16` / `#A64B00` | Pending, low stock |
| `--color-danger` / `-ink` | `#D63A3A` / `#B42828` | Errors, destructive actions (white text 4.6:1) |
| `--color-info` | `#1D5FA8` harbour | Neutral notices only |

Every pair meets WCAG AA; the e2e axe checks have no contrast exception. Never colour alone: pair it with a word or icon.

## Typography

| Token | Value |
| --- | --- |
| `--font-display` | Alexandria (named for the city; Arabic and Latin, variable weight): headings, prices, buttons, the brand |
| `--font-sans` | IBM Plex Sans Arabic (both scripts): reading text |
| `--font-mono` | IBM Plex Mono: part numbers (`.part-tag`) and codes only |

Scale: 12, 13, 15 (body), 17, 19, 22, 28 (page titles), 36, 48 (landing). Arabic gets roomier line heights (`:root[lang="ar"]`). Page titles bold; no tracked capitals; eyebrows only where they name a real context.

## Brand mark

`BrandMark`: a magnifier holding a hex nut on a petrol tag (دوّرلي, "find it for me"), drawn with tokens. `Logo`: the mark plus "Dawarly / دورلي" in Alexandria. The earlier PNG logos stay in `public/brand` unused.

## Landing page

Hero: headline, one large search, popular searches; beside it an exploded front brake (`BrakeDiagram`) with numbered callouts whose legend searches each part. The parts slide out along the axis once on load (`.explode`; reduced motion shows them in place). Then the three rules, live categories, "how a part reaches you" as a road (asphalt band, dashed mint lane, five numbered stops), live makes, the rules behind them, joining (shops and riders with their forms), FAQ, the asphalt footer. Phones get a bottom tab bar there (app pages use the sidebar drawer).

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
- Every app page: the sidebar from `md` (264px, 76px rail; current page is a lighter pill with a mint bar), a drawer below; the header bar holds breadcrumbs, search, notifications and the account.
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
- Sign-in lives at `/login` (`/sign-in` redirects). Split screen pinned left to right in both languages: the brand showcase on the left (`.auth-backdrop`, asphalt, with the mint lane line at its foot), the form card on the right; the brand name sits at the far left and the language switch at the far right, Arabic included (Mahmoud's request). On phones the showcase is a band above the form. No 3D or canvas.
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
