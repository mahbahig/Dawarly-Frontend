# Dawarly Frontend: Project Overview

Dawarly is a spare parts marketplace for cars and motorcycles, with a shop ERP added later. Buyers search by vehicle and part, see every verified shop that has a matching part, order from several shops in one cart, and pay cash on delivery. Dawarly's own riders carry each order from the shop to the buyer.

This repository is the **Next.js web client**. It holds the landing page, the buyer web app, the shop dashboard, the rider mobile web app and the admin panel. All data comes from the NestJS API in the separate Backend repository. The Electron desktop app (phase 2) will wrap the shop dashboard from this app.

Source of truth for product decisions: [Dawarly product and technical plan](https://claude.ai/artifact/S9DF3bz2c7LdD92HXygEYW). If this file and the plan disagree, the plan wins and this file gets fixed.

## Pilot (phase 1)

| Decision | Value |
| --- | --- |
| Market | Alexandria, Egypt only |
| Vehicles | Cars and motorcycles |
| Who sells | Verified shops only (parts shops and repair shops). Individuals never sell. |
| Payment | Cash on delivery only |
| Delivery | Dawarly freelance riders, paid per job |
| Languages | Arabic (default, right-to-left) and English |
| Clients in v1 | Web only. Mobile apps (React Native) and Electron desktop come in phase 2. |

## Areas of the app

| Area | Who | Main screens |
| --- | --- | --- |
| Landing page | Everyone | Value proposition for buyers, shops and riders; shop and rider sign-up forms; SEO pages |
| Buyer app | Car and bike owners | Sign in (phone OTP), My garage, search, part page with all offers, cart, checkout (COD), order tracking, reviews, part requests |
| Shop dashboard | Parts shops, repair shops | Verification, offers and stock, Excel/CSV and Google Sheets import, incoming orders and confirmation, order for a customer (mechanics), data export, staff |
| Rider app (mobile web) | Riders | Go online, live job offers, accept, pickup proof, delivery code, wallet |
| Admin panel | Dawarly staff | Shop and rider verification, catalog and fitment, moderation, disputes, cash reconciliation, leads |

## In scope for phase 1

Everything in the table above, responsive from phone to desktop, in Arabic and English, with server-rendered public pages (landing, part pages, search) for SEO.

## Out of scope for phase 1

- Consumer selling (never planned)
- Online payments
- Native mobile apps and the Electron desktop app
- Full ERP screens (POS, purchasing, accounting)
- VIN decode, image and voice search
- Cities other than Alexandria

## Related docs

- [architecture.md](architecture.md): stack, structure, data flow, invariants
- [code-standards.md](code-standards.md): naming, structure, patterns, testing rules
- [ai-workflow-rules.md](ai-workflow-rules.md): how an AI agent must work in this repo
- [ui-context.md](ui-context.md): design tokens and UI rules
- [progress-tracker.md](progress-tracker.md): unit status and session notes, the resume point
- [spec/](spec/README.md): feature specs, by status
