import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ar } from "@/lib/i18n/messages/ar";
import { en } from "@/lib/i18n/messages/en";
import type { SearchHit } from "@/lib/catalog/schemas";
import { parseSearchFilters } from "@/lib/catalog/search-params";
import { PartRequestForm } from "./PartRequestForm";
import { SearchBox } from "./SearchBox";
import { SearchFilterForm } from "./SearchFilterForm";
import { SearchResults } from "./SearchResults";

const G = "01934f4e-0000-7000-8000-000000000001";
const V = "01934f4e-0000-7000-8000-000000000002";
const C = "01934f4e-0000-7000-8000-000000000010";
const CHILD = "01934f4e-0000-7000-8000-000000000011";
const categories = [
  { category: { id: C, slug: "brakes", nameEn: "Brakes", nameAr: "فرامل", children: [] }, depth: 0 },
  { category: { id: CHILD, slug: "pads", nameEn: "Brake pads", nameAr: "تيل فرامل", children: [] }, depth: 1 },
];
const corolla = { generationId: G, variantId: V, year: 2016, label: "Toyota Corolla 2016" };

describe("SearchBox", () => {
  it("is a GET search form with suggestions that can carry the vehicle", () => {
    render(<SearchBox locale="ar" t={ar.search} suggestions={["فلتر زيت"]} defaultValue="تيل" vehicle={`${G}~~2016`} vehicleNote="لمركبتك: كورولا" />);
    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("method", "get");
    expect(form).toHaveAttribute("action", "/ar/search");
    const box = screen.getByRole("combobox", { name: ar.search.label });
    expect(box).toHaveValue("تيل");
    expect(box).toHaveAttribute("maxlength", "100");
    expect(form.querySelector(`datalist#${box.getAttribute("list")?.replace(/:/g, "\\:")} option`)).toHaveAttribute("value", "فلتر زيت");
    expect(form.querySelector('input[type="hidden"][name="vehicle"]')).toHaveValue(`${G}~~2016`);
    expect(screen.getByText("لمركبتك: كورولا")).toBeInTheDocument();
  });

  it("sends only the text when there is no vehicle", () => {
    render(<SearchBox locale="en" t={en.search} suggestions={[]} />);
    expect(screen.getByRole("search").querySelector('input[type="hidden"]')).toBeNull();
  });
});

describe("SearchFilterForm", () => {
  it("is a GET form to the search page that keeps the query and shows the current filters", () => {
    const filters = parseSearchFilters({ q: "pads", vehicle: `${G}~${V}~2016`, categoryId: CHILD, condition: "used", minPrice: "100" });
    render(<SearchFilterForm locale="en" t={en} filters={filters} categories={categories} vehicles={[corolla]} signedIn />);
    const form = screen.getByRole("form", { name: en.search.filters.title });
    expect(form).toHaveAttribute("method", "get");
    expect(form).toHaveAttribute("action", "/en/search");
    expect(form.querySelector('input[type="hidden"][name="q"]')).toHaveValue("pads");
    expect(screen.getByLabelText(en.search.filters.vehicle)).toHaveDisplayValue("Toyota Corolla 2016");
    expect(screen.getByLabelText(en.search.filters.category)).toHaveValue(CHILD);
    expect(screen.getByLabelText(en.search.filters.condition)).toHaveValue("used");
    expect(screen.getByLabelText(en.search.filters.minPrice)).toHaveValue(100);
    expect(screen.getByLabelText(en.search.filters.maxPrice)).toHaveValue(null);
    expect(screen.getByRole("link", { name: en.search.filters.clear })).toHaveAttribute("href", "/en/search?q=pads");
    expect(screen.queryByRole("link", { name: en.search.filters.addVehicle })).toBeNull();
  });

  it("indents child categories and offers every condition", () => {
    render(<SearchFilterForm locale="ar" t={ar} filters={parseSearchFilters({})} categories={categories} vehicles={[]} signedIn={false} />);
    const category = screen.getByLabelText(ar.search.filters.category);
    expect(within(category).getByRole("option", { name: /تيل فرامل/ }).textContent).toMatch(/^  تيل فرامل$/);
    const condition = screen.getByLabelText(ar.search.filters.condition);
    expect(within(condition).getAllByRole("option").map((o) => o.textContent)).toEqual([
      ar.search.filters.anyCondition,
      ar.condition.new,
      ar.condition.used,
      ar.condition.refurbished,
    ]);
  });

  it("keeps a shared link's vehicle selected even when it is not in the garage", () => {
    render(<SearchFilterForm locale="en" t={en} filters={parseSearchFilters({ generationId: G })} categories={[]} vehicles={[]} signedIn={false} />);
    expect(screen.getByLabelText(en.search.filters.vehicle)).toHaveDisplayValue(en.search.filters.chosenVehicle);
  });

  it("sends buyers without a vehicle to the garage, through sign-in when signed out", () => {
    const { rerender } = render(<SearchFilterForm locale="en" t={en} filters={parseSearchFilters({})} categories={[]} vehicles={[]} signedIn={false} />);
    expect(screen.getByRole("link", { name: en.search.filters.addVehicle })).toHaveAttribute("href", "/en/sign-in?next=%2Fen%2Fgarage");
    rerender(<SearchFilterForm locale="en" t={en} filters={parseSearchFilters({})} categories={[]} vehicles={[]} signedIn />);
    expect(screen.getByRole("link", { name: en.search.filters.addVehicle })).toHaveAttribute("href", "/en/garage");
  });
});

const hit = (over: Partial<SearchHit> = {}): SearchHit => ({
  part: { id: "p1", slug: "pads", nameEn: "Front brake pads", nameAr: "تيل فرامل أمامي", categoryId: CHILD },
  offers: { count: 2, minPricePiastres: 42050, maxPricePiastres: 85000, conditions: ["new", "used"] },
  fit: null,
  ...over,
});

describe("SearchResults", () => {
  it("shows each part with its lowest price, offer count, conditions and fit", () => {
    render(<SearchResults locale="en" t={en} hits={[hit({ fit: "check_engine" })]} filters={parseSearchFilters({ q: "pads" })} hasMore={false} />);
    const card = screen.getByTestId("search-result");
    expect(within(card).getByRole("link", { name: "Front brake pads" })).toHaveAttribute("href", "/en/parts/p1");
    expect(card).toHaveTextContent(/420\.50/);
    expect(card).toHaveTextContent("2 offers");
    expect(within(card).getByText(en.condition.used)).toBeInTheDocument();
    expect(within(card).getByText(en.search.fit.check_engine)).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("says so when a part has no offers, in Arabic too", () => {
    render(
      <SearchResults locale="ar" t={ar} hits={[hit({ offers: { count: 0, minPricePiastres: null, maxPricePiastres: null, conditions: [] } })]} filters={parseSearchFilters({ q: "x" })} hasMore={false} />,
    );
    expect(screen.getByRole("link", { name: "تيل فرامل أمامي" })).toHaveAttribute("href", "/ar/parts/p1");
    expect(screen.getByText(ar.search.noOffers)).toBeInTheDocument();
  });

  it("links to the previous and next pages, keeping the filters", () => {
    render(<SearchResults locale="en" t={en} hits={[hit()]} filters={parseSearchFilters({ q: "pads", condition: "new", page: "2" })} hasMore />);
    expect(screen.getByRole("link", { name: en.search.previous })).toHaveAttribute("href", "/en/search?q=pads&condition=new");
    expect(screen.getByRole("link", { name: en.search.next })).toHaveAttribute("href", "/en/search?q=pads&condition=new&page=3");
  });
});

describe("PartRequestForm", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test"));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  const defaults = { query: "turbo", categoryId: null, generationId: G, variantId: null, year: 2016 };

  it("asks signed-out buyers to sign in first", () => {
    render(<PartRequestForm text={en.partRequest} errors={en.errors} signedIn={false} signInHref="/en/sign-in?next=x" defaults={defaults} />);
    expect(screen.getByRole("link", { name: en.partRequest.signIn })).toHaveAttribute("href", "/en/sign-in?next=x");
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("sends the request with the search's vehicle and confirms", async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ request: { id: "r1", query: "turbo kit", description: "left", status: "open", createdAt: "2026-12-14T00:00:00.000Z" } }), { status: 201 }));
    vi.stubGlobal("fetch", fetch);
    render(<PartRequestForm text={en.partRequest} errors={en.errors} signedIn signInHref="" defaults={defaults} />);
    expect(screen.getByText(en.partRequest.vehicleNote)).toBeInTheDocument();
    const query = screen.getByLabelText(new RegExp(en.partRequest.query));
    expect(query).toHaveValue("turbo");
    await userEvent.type(query, " kit");
    await userEvent.type(screen.getByLabelText(en.partRequest.description), " left ");
    await userEvent.click(screen.getByRole("button", { name: en.partRequest.submit }));
    expect(await screen.findByText(en.partRequest.sent)).toBeInTheDocument();
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.test/v1/me/part-requests");
    expect(JSON.parse(init.body as string)).toEqual({ ...defaults, query: "turbo kit", description: "left" });
  });

  it("explains the open-request limit", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ code: "PART_REQUEST_LIMIT", message: "x", requestId: "r" }), { status: 409 })));
    render(<PartRequestForm text={en.partRequest} errors={en.errors} signedIn signInHref="" defaults={defaults} />);
    await userEvent.click(screen.getByRole("button", { name: en.partRequest.submit }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(en.errors.PART_REQUEST_LIMIT));
  });
});
