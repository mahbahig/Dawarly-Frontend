import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ar } from "@/lib/i18n/messages/ar";
import { en } from "@/lib/i18n/messages/en";
import type { ListedOffer } from "@/lib/catalog/schemas";
import { ConfidenceBadge, confidenceLevel } from "@/components/ui";
import { OfferList } from "./OfferList";

vi.mock("next/navigation", () => ({ useParams: () => ({ locale: "en" }), useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const offer = (over: Partial<ListedOffer> = {}): ListedOffer => ({
  id: "o1",
  condition: "new",
  pricePiastres: 85000,
  availableQuantity: 10,
  warrantyDays: 90,
  notes: null,
  photos: [],
  shop: { id: "s1", name: "El Nour Parts" },
  branch: { id: "b1", area: "Sidi Gaber" },
  updatedAt: "2026-12-14T00:00:00.000Z",
  ...over,
});
const photoUrl = (path: string) => `https://api.test${path}`;

describe("OfferList", () => {
  it("shows shop, area, price, condition, stock and warranty", () => {
    render(<OfferList partId="p1" locale="en" t={en} offers={[offer()]} photoUrl={photoUrl} />);
    const card = screen.getByTestId("offer");
    expect(card).toHaveTextContent("El Nour Parts");
    expect(card).toHaveTextContent("Sidi Gaber");
    expect(card).toHaveTextContent("EGP 850");
    expect(within(card).getByText(en.condition.new)).toBeInTheDocument();
    expect(within(card).getByText(en.part.inStock)).toBeInTheDocument();
    expect(within(card).getByText("90-day warranty")).toBeInTheDocument();
    // Each offer can go in the cart (F7); quantity up to the stock shown, at most 10.
    expect(within(card).getByRole("button", { name: en.cart.add })).toBeInTheDocument();
    expect(within(card).getAllByRole("option")).toHaveLength(10);
  });

  it("calls out low stock, no warranty, notes and photos", () => {
    render(
      <OfferList
        partId="p1"
        locale="ar"
        t={ar}
        offers={[offer({ condition: "used", availableQuantity: 1, warrantyDays: 0, notes: "نص عمر", photos: [{ url: "/v1/files/a.webp?exp=1&sig=x" }] })]}
        photoUrl={photoUrl}
      />,
    );
    const card = screen.getByTestId("offer");
    expect(within(card).getByText(ar.condition.used)).toBeInTheDocument();
    expect(card).toHaveTextContent("فاضل 1 بس");
    expect(within(card).getByText(ar.part.noWarranty)).toBeInTheDocument();
    expect(card).toHaveTextContent("نص عمر");
    const img = within(card).getByRole("img");
    expect(img).toHaveAttribute("src", "https://api.test/v1/files/a.webp?exp=1&sig=x");
    expect(img.getAttribute("alt")).toContain("El Nour Parts");
  });

  it("lists offers in the order given (the API sorts them)", () => {
    render(<OfferList partId="p1" locale="en" t={en} offers={[offer({ id: "a", shop: { id: "1", name: "First" } }), offer({ id: "b", shop: { id: "2", name: "Second" } })]} photoUrl={photoUrl} />);
    expect(screen.getAllByTestId("offer").map((o) => o.textContent)).toEqual([expect.stringContaining("First"), expect.stringContaining("Second")]);
  });
});

describe("fitment confidence", () => {
  it("maps 0–100 to three levels, shown as words", () => {
    expect([100, 80, 79, 50, 49, 0].map(confidenceLevel)).toEqual(["high", "high", "medium", "medium", "low", "low"]);
    render(<ConfidenceBadge confidence={40} labels={en.part.confidence} />);
    expect(screen.getByText(en.part.confidence.low)).toBeInTheDocument();
  });
});
