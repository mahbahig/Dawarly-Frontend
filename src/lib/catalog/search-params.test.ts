import { describe, expect, it } from "vitest";
import { canonicalSearchQuery, hasSearch, parseSearchFilters, searchHref, toApiQuery } from "./search-params";

const G = "01934f4e-0000-7000-8000-000000000001";
const V = "01934f4e-0000-7000-8000-000000000002";

describe("search filters in the URL", () => {
  it("reads every filter", () => {
    expect(
      parseSearchFilters({
        q: "  فلتر زيت ",
        generationId: G,
        variantId: V,
        year: "2016",
        categoryId: G,
        condition: "used",
        minPrice: "100",
        maxPrice: "500",
        page: "2",
      }),
    ).toEqual({ q: "فلتر زيت", generationId: G, variantId: V, year: 2016, categoryId: G, condition: "used", minPrice: 100, maxPrice: 500, page: 2 });
  });

  it("drops anything malformed instead of passing it on", () => {
    expect(
      parseSearchFilters({ generationId: "nope", variantId: V, year: "1900", condition: "broken", minPrice: "-5", page: "99", categoryId: "' OR 1" }),
    ).toEqual({ q: "", page: 1, generationId: undefined, variantId: undefined, year: undefined, categoryId: undefined, condition: undefined, minPrice: undefined, maxPrice: undefined });
  });

  it("ignores a variant or year without its vehicle, swaps a reversed price range, takes the first of repeated keys", () => {
    const filters = parseSearchFilters({ variantId: V, year: "2016", minPrice: "900", maxPrice: "100", q: ["a", "b"] });
    expect(filters).toMatchObject({ variantId: undefined, year: undefined, minPrice: 100, maxPrice: 900, q: "a" });
  });

  it("reads the filter form's single vehicle value, which wins over separate fields", () => {
    expect(parseSearchFilters({ vehicle: `${G}~${V}~2016`, generationId: V })).toMatchObject({ generationId: G, variantId: V, year: 2016 });
    expect(parseSearchFilters({ vehicle: `${G}~~` })).toMatchObject({ generationId: G, variantId: undefined, year: undefined });
    expect(parseSearchFilters({ vehicle: "", generationId: G })).toMatchObject({ generationId: undefined });
    expect(parseSearchFilters({ vehicle: "junk~x~y" })).toMatchObject({ generationId: undefined });
  });

  it("caps the query at 100 characters", () => {
    expect(parseSearchFilters({ q: "x".repeat(300) }).q).toHaveLength(100);
  });

  it("sends piastres to the API", () => {
    const query = toApiQuery(parseSearchFilters({ q: "x", minPrice: "150", maxPrice: "2000" }), 20);
    expect(query).toMatchObject({ q: "x", minPrice: 15000, maxPrice: 200000, page: 1, limit: 20 });
  });

  it("round-trips through the URL", () => {
    const filters = parseSearchFilters({ q: "تيل فرامل", generationId: G, condition: "new", page: "3" });
    const href = searchHref("ar", filters);
    expect(href).toBe(`/ar/search?q=${encodeURIComponent("تيل فرامل").replace(/%20/g, "+")}&generationId=${G}&condition=new&page=3`);
    const back = parseSearchFilters(Object.fromEntries(new URL(href, "http://x").searchParams));
    expect(back).toEqual(filters);
    expect(searchHref("en", filters, { page: 1, condition: undefined })).toBe(`/en/search?q=${"تيل فرامل".replace(" ", "+").replace(/[^\s+]+/g, (s) => encodeURIComponent(s))}&generationId=${G}`);
  });

  it("knows when there is nothing to search for", () => {
    expect(hasSearch(parseSearchFilters({}))).toBe(false);
    expect(hasSearch(parseSearchFilters({ categoryId: G }))).toBe(true);
  });
});

describe("canonicalSearchQuery", () => {
  it("cleans a submitted filter form and leaves clean URLs alone", () => {
    const submitted = new URLSearchParams({ q: "تيل", vehicle: `${G}~~2016`, categoryId: "", condition: "", minPrice: "", maxPrice: "300" });
    const clean = canonicalSearchQuery("ar", submitted);
    expect(new URLSearchParams(clean!)).toEqual(new URLSearchParams({ q: "تيل", generationId: G, year: "2016", maxPrice: "300" }));
    expect(canonicalSearchQuery("ar", new URLSearchParams(clean!))).toBeNull();
  });

  it("drops unknown and malformed parameters", () => {
    expect(canonicalSearchQuery("en", new URLSearchParams("q=x&utm=1&page=abc"))).toBe("q=x");
    expect(canonicalSearchQuery("en", new URLSearchParams(""))).toBeNull();
    expect(canonicalSearchQuery("en", new URLSearchParams("page=1"))).toBe("");
  });
});
