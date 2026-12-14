# nShare design reference: measured specification and Dawarly mapping

Mahmoud's directive (2026-12-14): Dawarly takes nShare's actual design
structure and visual language, with Dawarly's own brand, colours, languages
and functionality. This file records what nShare **actually is**, measured
from the running reference app, and how each part maps onto Dawarly.

## 0. How this was gathered, and what could not be

- The running nShare reference (local deployment) was opened in a headless
  Chromium (Playwright), signed in with the account Mahmoud provided, and
  explored read-only. Its self-signed certificate was accepted for that local
  host only. Credentials were passed to the browser at run time and are not
  stored in this repository, in scripts or in history. Nothing was changed in
  nShare: only navigation, opening menus and dialogs (then closing them), the
  cookie banner's "Reject caching" choice (device-only), and collapsing the
  sidebar (restored).
- Values below come from nShare's own stylesheets (its `--osl-*` design
  tokens and component rules, read from the loaded CSS) and from computed
  styles of rendered elements. Nothing is estimated from pixels unless marked.
- **Not accessible:** the account is an "Employee". nShare's administration
  pages (`/admin`, `/admin/*`) redirect to Home, so nShare's admin dashboards
  and admin consoles could **not** be inspected. Dawarly's admin and super
  admin pages therefore use the nShare patterns that were inspected (Home
  dashboard, page header, cards, tables, menus, dialogs, empty states), not an
  invented admin design. If an admin account for nShare is provided later,
  those pages should be compared again.
- Screenshots: `nshare/` next to this file (catalogue in `nshare/README.md`).
  Personal details (email, name) are masked in them.

## 1. Layout (shell)

| Part | nShare value |
| --- | --- |
| Page background (`--osl-color-bg-app`) | `#edede7` light, `#0e0e0f` dark |
| Sidebar | width `280px` (`--osl-sidebar-width`), rail `80px` (`--osl-sidebar-rail-width`); background `--osl-color-brand` `#19191b` in **both** themes; full height (`h-dvh`), sticky; corner radius `0 28px 28px 0` (`--osl-radius-2xl` on the content side) |
| Sidebar header | padding `36px 16px 20px 24px`; logo + collapse toggle (40px round icon button); "TEAM WORKSPACE" overline under the logo (11px, 600, tracking 0.24em micro style, muted on-brand colour) |
| Navigation list | padding `16px 0 16px 20px` (inset on the start side); items `display:grid; gap:4px` |
| Nav item | height `48px`; padding `0 16px`; gap `12px`; `margin-right: 20px` (end side); radius full; 14px / 500; text white; icon 20px; hover background `rgb(255 255 255 / .06)` |
| Active nav item | **joins the content area**: `margin-right: 0`, radius full on the start side only, background = page background (`--osl-color-bg-app`), text `--osl-color-primary-ink`, 600; two 16px pseudo-elements above and below draw inverted (concave) corners with `box-shadow: 6px 6px 0 6px var(--bg-app)` / `6px -6px 0 6px …` |
| Rail mode | items centred, `margin-right: 12px`, labels visually hidden; active item keeps the tab shape |
| Sidebar footer | storage card (on-brand overlay `rgb(255 255 255 / .08)`, radius 16px, padding 16px, meter 6px with `--osl-meter-on-brand` on `#3a3a3d`), then a divider (`rgb(255 255 255 / .09)`), then the profile button (44px avatar, name 14/600, email 12px muted, chevron), margin `12px 20px 24px` |
| Content panel | `bg-content` `#f6f6f2` (dark `#121213`), radius `24px`, margin `16px` (8px on phones) around it; everything except the sidebar lives inside it |
| Header row (inside the panel) | starts 24px from the panel top; 48px tall; breadcrumbs (home icon + "Workspace / Page", 14px, current page 600) · pill search · icon buttons (40px round: upload, notifications with red count badge) · avatar 40px tonal + chevron (account menu); gap 24px |
| Search | height `48px`, max width `552px`, radius full, background `--osl-color-primary-tint-subtle` `#f5f9ee`, border 1px `#e4e4de`, padding-inline-start 44px (icon) |
| Main | padding `0 24px 24px` (12px on phones) (`--osl-page-padding-x: 24px`) |
| Breakpoints | Tailwind defaults: `md` 768px (rail sidebar), `lg` 1024px (full sidebar); below `md` the sidebar becomes a drawer opened from a burger in the header |

## 2. Typography

| Token | Size / line / weight |
| --- | --- |
| Body font | "Inter Variable", Inter, system-ui |
| Display font (h1–h3, hero) | "Plus Jakarta Sans Variable", heading tracking `-0.02em` |
| display | 44 / 64 / 800 |
| hero (dashboard greeting) | 40 / 48 / 800 |
| h1 (page title) | 32 / 40 / 800 |
| h2 | 22 / 30 / 700 |
| h3 (section title, e.g. "Recent files") | 20 / 28 / 700 |
| title-sm (card titles) | 16 / 24 / 600 |
| body | 14 / 20 |
| small | 13 / 18 |
| label / caption | 12 / 16 |
| overline (eyebrows "PROJECTS", "YOUR ACCOUNT") | 11 / 16, 600, tracking 0.12em, uppercase, `--osl-color-primary-ink` |
| micro ("TEAM WORKSPACE") | 10 / 12, tracking 0.24em |

Page header pattern on every page: overline eyebrow → h1 → one-line
description (14px secondary), actions at the end of the same block.

## 3. Colour tokens (light / dark)

Brand `#19191b` / `#19191b`; primary `#8dc63f` (hover `#7fb735`, active
`#73a82e`); primary ink `#3f7614` / `#a6d468`; primary tint `#eef6e3` /
`#26301a`; tint subtle `#f5f9ee` / `#1c2215`; bg-app `#edede7` / `#0e0e0f`;
bg-content `#f6f6f2` / `#121213`; surface `#ffffff` / `#19191b`; surface
subtle `#fafaf7` / `#161617`; surface tonal `#f0f0ea` / `#232325`; text
`#19191b` / `#f5f5f2`; secondary `#5b5a5f` / `#a8a8ab`; disabled `#a8a8ab` /
`#5b5a5f`; border subtle `#e4e4de` / `#2a2a2d`; border control `#8c8b90` /
`#77767b`; focus `#3f7614` / `#a6d468` (on brand `#8dc63f`); success
`#0b7350` (tint `#dffaf3`); warning `#80591c` (icon `#ffb533`, tint
`#fff4e0`); danger `#c8232f` (tint `#ffedee`); scrim `rgb(18 18 19 / .45)` /
`rgb(0 0 0 / .7)`; text on primary `#18200a`.

## 4. Shape, elevation, motion

- Radii: xs 4, sm 8, md 10, lg 16, xl 24, 2xl 28, full.
- Overlay shadow: `0 12px 32px rgb(24 32 10 / .14), 0 2px 6px rgb(24 32 10 / .06)`
  (dark: `0 0 0 1px rgb(255 255 255 / .08), 0 12px 32px rgb(0 0 0 / .5), 0 2px 6px rgb(0 0 0 / .3)`).
  Cards and tables have **no shadow and no border**: white surface on the
  content background.
- Motion: fast 120ms, base 180ms, slow 240ms, `cubic-bezier(0.2, 0, 0, 1)`;
  menus and panels enter with `opacity 0 → 1, translateY(12px) → 0` in 180ms.
- Layers: sticky 100, sidebar 200, drawer 300, dropdown 400, modal 500, toast 600, tooltip 700.

## 5. Components

| Component | nShare |
| --- | --- |
| Button | pill (radius full), height 40 (sm 32 / 13px / padding 14; lg 44 / padding 24), padding 0 20px, gap 8, 14px 600; variants: **primary** (primary bg, dark text), **tonal** (surface tonal bg, primary-ink text; hover primary tint), **ghost** (transparent, text; hover tonal), **danger** (solid danger, white), **on-brand** (white 8% overlay on the dark brand); disabled opacity .55 |
| Icon button | 40px round, transparent, hover `primary-tint-subtle` |
| Input | height **48px** (md 40px with 13px text), padding 0 16px, radius **10px**, border 1px `border-control` `#8c8b90`, surface background; hover border secondary; focus border + 2px outline in focus colour; invalid border danger; labels above (14px/600 for page forms, 12px/600 caption for filter labels), hint and error under |
| Select | the input with a chevron (16px) at the end, padding-end 40px |
| Checkbox | 18px, radius 4, border 1.5px control; checked = primary with dark tick |
| Card | white surface, radius **16px**, padding 24px, no border/shadow; header row with icon, status badge and "⋯" (32px round) menu; footer row separated by a 1px subtle line |
| Badge | height 20px, radius full, padding 0 8px, 12px 600; tint background + ink text (System, Active, Viewer…) |
| Table | inside a white rounded (16px) container; header 40px, 12px 600 secondary, background `surface-subtle`; rows **56px**, 13px, padding 8px 16px, 1px subtle bottom border (none on the last row); hover `primary-tint-subtle`; sort buttons inline with an arrow; selection checkboxes in the first column; row actions "⋯" at the end; above the table: count ("1 item") at the start, sort + List/Grid segmented switch at the end |
| Tabs | underline tabs: 14px 600, icon + label, active = primary-ink text with a 2px primary-ink underline; optional count pill ("Unread 1") |
| Segmented switch | tonal track, active segment white (or primary for the theme switch) pill |
| Dropdown menu | white, radius 10px, overlay shadow, padding 8px; items ~40px, 14px, icon 16px + label, gap 12, hover tint-subtle; separators 1px subtle |
| Account menu | header (name 14/600, email 12 secondary), "Theme" label + segmented Light/Dark/System (active primary), then items with icons (My account, Keyboard shortcuts, Sign out) |
| Notifications panel | 400px popover under the bell: header "Notifications" + "Mark all as read" link; rows with unread dot (primary), title 14/600, body 13 secondary, date 12; footer link "View all notifications" |
| Notifications page | page header + tabs All / Unread (count); list in one white card; each row: dot, title, body, date, "Mark as read/unread" at the end; unread rows tinted `primary-tint-subtle`; "End of your notifications" footnote |
| Dialog | native `<dialog>`, radius **24px**, overlay shadow, widths sm 400 / md 560 / lg 720, panel padding 24 (lg 32), gap 20; title 20/700 display; close = 40px round icon button top-end; actions end-aligned, gap 12; backdrop scrim |
| Drawer | 480px from the end side, radius 24 on the start corners |
| Toast | bottom-end dock (400px), white, radius 10, overlay shadow, icon by tone, dismiss 32px round |
| Alert (info) | `primary-tint`-ish tinted box, radius 16, shield icon, title 14/600, body 13 secondary, dismiss × |
| Empty state | inside a white card: 56px rounded-16 tile in primary tint with a primary-ink icon, title h3 (20/700 display), description 14 secondary, a tonal action button |
| Inline empty (dashboard) | dashed 1px control border, radius 16, icon + text + tonal pill action |
| Dashboard hero | dark brand banner (brand bg, faint 40px grid, primary glow), radius 24, padding 48/40; overline in **primary on dark**, greeting hero 40/48/800 white, description white 70%; illustration cards at the end side |
| Dashboard sections | h3 title at the start, "View all" link (13px 600 primary-ink) at the end; card grid below |
| Settings page | narrower column (max ~880px) centred in the content; one white card per topic (Profile, Storage, Password, Sessions, Cookies); topic title 14/600, help 14 secondary; field rows label-left/value-right for read-only facts; buttons primary or tonal |
| Sign-in | split: dark brand panel 39% (46% wide) with logo, display headline, product illustration cards; light side with a 592px white card (radius 24), overline "ACCOUNT ACCESS", h1 "Welcome back", form, primary full-width button, invitation note |
| Error page | the empty-state card: "This page is not available", tonal "Back to Home" |

## 6. Phone

Header becomes: burger (opens the sidebar as a drawer from the start side),
logo mark, compact search, upload, bell, avatar. Content panel keeps the 24px
radius with 8px outer margin. Cards stack one per row. The drawer is the full
sidebar (280px) over a scrim.

## 7. Mapping to Dawarly

Dawarly keeps its identity: deep harbour blue as the brand, amber as the
accent, Arabic first. The mapping keeps nShare's *relationships* (a dark brand
frame, a bright primary for actions, tinted surfaces, the same contrast
ladder):

| nShare role | Dawarly value (light / dark) |
| --- | --- |
| brand (sidebar, dashboard hero, sign-in panel) `#19191b` | Dawarly deep navy `#0b2536` / `#0b1a26` |
| primary (buttons, checked, meters, unread dot) `#8dc63f` | Dawarly harbour blue `#14598a` / `#6fb2e0` (white text on light, dark text on dark) |
| primary ink (links, active nav text, eyebrows, active tab) `#3f7614` | `#0f4c75` / `#8cc4ea` |
| primary tint / subtle | `#e3eef6` / `#f1f6fa` (dark `#15314a` / `#10202d`) |
| primary-on-dark (hero overline, focus on brand, sidebar meter) `#8dc63f` | Dawarly amber `#f0a55c` (the accent appears where nShare puts its bright green on black) |
| bg-app / bg-content / surface | `#e8edf1` / `#f3f6f8` / `#ffffff` (dark `#070d12` / `#0c141b` / `#111b24`) |
| surface tonal / subtle | `#eaf0f4` / `#f8fafb` (dark `#1a2632` / `#0f1820`) |
| text / secondary / disabled | `#0f1b26` / `#4f5d6b` / `#a3adb7` (dark `#e5ecf2` / `#a5b3c0` / `#5d6b78`) |
| border subtle / control | `#dde4ea` / `#8592a0` (dark `#223140` / `#6f7f8f`) |
| success / warning / danger | Dawarly's existing semantic colours |
| Fonts | English: Inter (body) + Plus Jakarta Sans (headings), as nShare. Arabic: IBM Plex Sans Arabic for both (neither nShare font has Arabic glyphs). All three are SIL OFL, served by `next/font` (no new package). |

Right to left: the whole shell mirrors (sidebar on the right, the active
tab's concave corners on its left, search icon and chevrons mirrored, drawer
from the right); icons with a natural orientation (upload, bell, user) do not
flip. All spacing is written with logical properties.

## 8. Component mapping (nShare → Dawarly)

| nShare | Dawarly |
| --- | --- |
| sidebar (brand, tab-style active item, rail, storage card, profile) | `components/shell/Sidebar.tsx`: same structure; groups (Shopping, Shop, Administration, Account) use the section label; the storage card becomes a context card (active vehicle for buyers, shop and verification for shop members, role and 2FA state for admins) — real data only |
| header row (breadcrumbs, search pill, actions, avatar menu) | `AppShell` top bar: breadcrumbs from `PageHeader`, part search pill (GET /search), cart (buyers), notifications popover, account menu with the theme segmented switch and language |
| page header (overline, h1, description, actions) | `PageHeader` with an `eyebrow` |
| Home dashboard (dark hero + sections + cards) | Dawarly role homes: buyer `/home`, shop overview, Control Plane `/admin` |
| card grid (projects) | vehicles (garage), shop cards, figures |
| table (file list) | `DataTable` (offers, admins, inbox, orders) |
| notifications panel and page | `NotificationsMenu` + a notifications page |
| My account (cards per topic) | `/account`, `/account/security` |
| dialog / drawer / toast / menu | `components/ui` Dialog, ConfirmDialog, Toast, DropdownMenu |
| empty state / not available | `EmptyState`, not-found page |
| sign-in split | `/login` |

## 9. Deliberate deviations (and why)

- **Medium buttons are 44px, not 40px.** Dawarly's accessibility rule (44px
  touch targets, enforced by `e2e/foundation.spec.ts`) wins over nShare's 40px.
  Small buttons keep nShare's 32px with a mouse and grow to 44px on touch.
- **Arabic typography.** Plus Jakarta Sans and Inter have no Arabic; Arabic
  uses IBM Plex Sans Arabic with roomier line heights, and the overline style
  drops capitals and letter spacing (Arabic has neither).
- **Admin pages.** nShare's admin consoles could not be inspected (see §0); the
  Control Plane uses nShare's Home dashboard pattern.
