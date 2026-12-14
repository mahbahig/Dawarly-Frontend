# F6: Search and part pages

**Status:** Planned · **Repo:** Frontend · **Depends on:** F5, Backend B10

## Summary

Search parts by name (Arabic or English), category or part number, filtered by vehicle; part pages show all offers.

## Documentation

What the user sees and can do, and which API endpoints it uses. Update this section to match what was actually built before moving the spec to `implemented/`.

- Search bar with suggestions; results show one card per part with lowest price and offer count.
- Filters: vehicle, category, condition, price, distance.
- Part page (server rendered, SEO): photos, part numbers, fitment with confidence, offers list (shop, rating, condition, price, delivery estimate).
- Empty results lead to a part request form.
- Out-of-stock offers are not shown as buyable.

## Plan

1. Search page and URL-driven filters.
2. Part page with metadata and structured data.
3. Part request form.

## Acceptance criteria

- [ ] Filters are reflected in the URL and shareable.
- [ ] Part pages are indexable with correct metadata in both languages.

## Tests

- Component: filters, offer list states.
- Playwright: search to part page in both locales; empty state to part request.

## Open questions

- None yet.
