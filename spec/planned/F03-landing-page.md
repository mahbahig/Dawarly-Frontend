# F3: Landing page and sign-up forms

**Status:** Planned · **Repo:** Frontend · **Depends on:** F2, Backend B5

## Summary

A fast, SEO-friendly landing page that explains Dawarly to buyers, shops and riders and collects shop and rider sign-ups before launch.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Sections: hero with search teaser, how it works (buyer), for shops, for riders, Alexandria pilot, FAQ, footer.
- Shop sign-up: name, shop name, type (parts shop, repair shop, both), phone, area, consent.
- Rider sign-up: name, phone, area, vehicle type (motorcycle, car), consent.
- Posts to `POST /v1/leads`; shows a thank-you state; handles rate limit and validation errors.
- Metadata, Open Graph and structured data in both languages.

## Plan

1. Content draft in both languages for Mahmoud to review.
2. Static page under `(marketing)`; forms as small client components.
3. Lighthouse and axe checks.

## Acceptance criteria

- [ ] LCP under 2.5 s on a throttled mobile profile.
- [ ] Forms validate on the client and show API errors per field.
- [ ] No serious axe violations in either language.

## Tests

- Component: form validation and error states.
- Playwright: submit both forms against a mocked or seeded API, in ar and en.

## Open questions

- Copy, logo and imagery from Mahmoud.
- Contact channels to show (WhatsApp, phone, social).
