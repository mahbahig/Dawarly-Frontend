# Dawarly Frontend: UI Context

Design tokens and UI rules. Tokens become CSS variables in `src/app/globals.css` (unit F1) **before any feature UI is built**, and Tailwind reads them through `@theme`. Components use tokens only; a hard-coded colour, size or spacing value is a review failure.

> Status: starting values. No brand identity exists yet (logo, final colours). When Mahmoud supplies one, change the values here and in `globals.css` together; token names stay the same so components do not change.

## Principles

1. **Arabic first.** Default locale `ar`, `dir="rtl"`. English is a full equal, not a translation afterthought.
2. **Phone first.** Most buyers and every rider use a phone. Design at 360 px wide, then scale up.
3. **Trust over decoration.** Clear prices, seller ratings, part condition and fitment confidence are the most important things on screen.
4. **Readable in the street.** The rider app is used outdoors: large text, high contrast, big touch targets.
5. **One system.** Every screen is built from the primitives in `src/components/ui/`.

## Colour tokens

Light theme values. Dark theme values in brackets (dark mode is phase 2; define the variables now so it is a values-only change).

| Token | Light [Dark] | Use |
| --- | --- | --- |
| `--color-brand` | `#0F3D5E` [`#5FA8D3`] | Primary actions, links, header |
| `--color-brand-hover` | `#0B2E47` [`#86BFE0`] | Hover and pressed states of brand |
| `--color-brand-fg` | `#FFFFFF` [`#0B1620`] | Text on brand |
| `--color-accent` | `#F28C28` [`#F5A55A`] | Highlights, badges, the cart count. Never body text. |
| `--color-bg` | `#F7F8FA` [`#0B1620`] | Page background |
| `--color-surface` | `#FFFFFF` [`#13212E`] | Cards, sheets, inputs |
| `--color-surface-muted` | `#EEF1F4` [`#1A2B3A`] | Secondary panels, table stripes |
| `--color-border` | `#D9DEE4` [`#2A3B4B`] | Dividers, input borders |
| `--color-fg` | `#14202B` [`#E8EEF3`] | Body text |
| `--color-fg-muted` | `#5B6875` [`#9DAAB6`] | Secondary text, hints |
| `--color-success` | `#1A7F37` [`#4CC46F`] | Delivered, verified, in stock |
| `--color-warning` | `#9A5B00` [`#F0B44C`] | Pending confirmation, low stock, medium fitment confidence |
| `--color-danger` | `#C62828` [`#EF6B6B`] | Errors, rejected, out of stock, destructive actions |
| `--color-info` | `#1565C0` [`#64A8F0`] | Neutral notices |
| `--color-focus` | `#F28C28` [`#F5A55A`] | Focus ring |

All text/background pairs must meet WCAG AA (4.5:1 for body text, 3:1 for large text and UI parts). Check any value change with a contrast tool.

### Part condition and status colours

| Meaning | Token |
| --- | --- |
| New | `--color-success` |
| Used | `--color-warning` |
| Refurbished | `--color-info` |
| Fitment confidence high / medium / low | `--color-success` / `--color-warning` / `--color-fg-muted` |

Never use colour alone: always pair it with a word or icon.

## Typography

| Token | Value |
| --- | --- |
| `--font-sans` | `"IBM Plex Sans Arabic", "IBM Plex Sans", system-ui, sans-serif` (loaded with `next/font/google`; covers Arabic and Latin) |
| `--font-mono` | `"IBM Plex Mono", ui-monospace, monospace` (part numbers, codes) |

| Token | Size / line height | Use |
| --- | --- | --- |
| `--text-xs` | 12px / 18px | Legal, captions |
| `--text-sm` | 14px / 22px | Secondary text |
| `--text-base` | 16px / 26px | Body (never smaller for body text) |
| `--text-lg` | 18px / 28px | Card titles, rider app body |
| `--text-xl` | 22px / 30px | Section titles |
| `--text-2xl` | 28px / 36px | Page titles |
| `--text-3xl` | 36px / 44px | Landing hero |

Weights: 400 regular, 500 medium, 700 bold. Arabic needs the larger line heights above; do not tighten them.

Numbers: prices and part numbers use Western digits (0-9) in both locales by default, as most Egyptian online shops do; confirm with Mahmoud.

## Spacing, radius, shadow

| Token | Value |
| --- | --- |
| `--space-1` … `--space-12` | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px |
| `--radius-sm` | 6px (inputs, badges) |
| `--radius-md` | 10px (buttons, cards) |
| `--radius-lg` | 16px (sheets, modals) |
| `--radius-full` | 9999px (pills, avatars) |
| `--shadow-sm` | `0 1px 2px rgb(16 24 40 / 0.06)` |
| `--shadow-md` | `0 4px 12px rgb(16 24 40 / 0.08)` |
| `--shadow-lg` | `0 12px 32px rgb(16 24 40 / 0.12)` |

Touch targets: at least 44 × 44 px (48 px in the rider app).

## Layout

| Token | Value |
| --- | --- |
| Breakpoints | `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px (Tailwind defaults) |
| `--container-max` | 1200px |
| Page gutter | 16px on phones, 24px from `md`, 32px from `lg` |

- Logical properties only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`). Direction-aware icons flip in RTL.
- Buyer app: bottom navigation on phones (Home, Search, Garage, Cart, Account); top header on desktop.
- Shop dashboard: side navigation from `lg`, drawer below.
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
- Sign-in lives at `/login` (`/sign-in` redirects). Split screen pinned left to right in both languages: the brand showcase on the left (`.auth-backdrop`, `.auth-grid`, a floating price preview `.float-slow`, text with `.rise-in`), the form card on the right; the brand name sits at the far left and the language switch at the far right, Arabic included (Mahmoud's request). On phones the showcase is a band above the form. No 3D or canvas.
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
