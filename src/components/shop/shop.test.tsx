import { fireEvent, render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/components/i18n/Link";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { ar } from "@/lib/i18n/messages/ar";
import { en } from "@/lib/i18n/messages/en";
import { piastresToPounds, poundsToPiastres, type ShopOffer } from "@/lib/shop/schemas";
import { OfferForm } from "./OfferForm";

/** These tests show the English UI, so internal links and redirects carry /en. */
const render = (ui: ReactElement) => rtlRender(<LocaleProvider locale="en">{ui}</LocaleProvider>);

const router = { push: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useParams: () => ({ locale: "en" }), useRouter: () => router }));
const api = vi.hoisted(() => ({ createOffer: vi.fn(), updateOffer: vi.fn(), findParts: vi.fn(), addOfferPhoto: vi.fn(), removeOfferPhoto: vi.fn() }));
vi.mock("@/lib/shop/api", () => api);

const branches = [{ id: "b1", name: "Main", area: "Sidi Gaber", isActive: true }];
const submit = (name: string) => fireEvent.submit(screen.getByRole("form", { name }));

beforeEach(() => vi.clearAllMocks());

describe("prices typed in pounds", () => {
  it.each([
    ["850", 85000],
    ["420.5", 42050],
    ["420.50", 42050],
    ["١٢٠٫٧٥", 12075],
    [" 1,5 ", 150],
    ["0.01", 1],
  ])("%s is %i piastres", (input, piastres) => expect(poundsToPiastres(input)).toBe(piastres));

  it.each(["", "abc", "-5", "1.234", "1e3", "12 34", "123456789"])("%s is not a price", (input) => expect(poundsToPiastres(input)).toBeNull());

  it("shows piastres back as the pounds a shop would type", () => {
    expect(piastresToPounds(85000)).toBe("850");
    expect(piastresToPounds(42050)).toBe("420.5");
    expect(piastresToPounds(12075)).toBe("120.75");
    expect(poundsToPiastres(piastresToPounds(12075))).toBe(12075);
  });
});

describe("OfferForm", () => {
  it("checks the fields before sending", async () => {
    render(<OfferForm locale="en" t={en} orgId="o1" branches={branches} />);
    await userEvent.clear(screen.getByLabelText(/^Quantity available/));
    await userEvent.type(screen.getByLabelText(/^Quantity available/), "lots");
    submit(en.shop.form.newTitle);
    expect(await screen.findByText(en.shop.form.errors.title)).toBeInTheDocument();
    expect(screen.getByText(en.shop.form.errors.price)).toBeInTheDocument();
    expect(screen.getByText(en.shop.form.errors.quantity)).toBeInTheDocument();
    expect(api.createOffer).not.toHaveBeenCalled();
  });

  it("matches a catalog part, sends whole piastres and opens the new offer", async () => {
    api.findParts.mockResolvedValue([{ id: "p1", slug: "pads", nameEn: "Front brake pads", nameAr: "تيل فرامل أمامي", categoryId: "c" }]);
    api.createOffer.mockResolvedValue({ id: "new-offer" });
    render(<OfferForm locale="en" t={en} orgId="o1" branches={branches} />);
    await userEvent.type(screen.getByLabelText(/^Offer title/), "Ceramic front pads");
    await userEvent.type(screen.getByRole("searchbox", { name: en.shop.form.partSearch }), "brake");
    await userEvent.click(await screen.findByRole("button", { name: "Front brake pads" }, { timeout: 2000 }));
    expect(screen.getByTestId("chosen-part")).toHaveTextContent("Chosen part: Front brake pads");
    await userEvent.selectOptions(screen.getByLabelText(/^Condition/), "used");
    await userEvent.type(screen.getByLabelText(/^Price in EGP/), "420.50");
    submit(en.shop.form.newTitle);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/en/shop/o1/offers/new-offer"));
    expect(api.createOffer).toHaveBeenCalledWith("o1", {
      branchId: "b1",
      partId: "p1",
      title: "Ceramic front pads",
      partNumber: null,
      sku: null,
      condition: "used",
      pricePiastres: 42050,
      quantity: 1,
      warrantyDays: 0,
      notes: null,
    });
  });

  it("edits an offer in Arabic and shows the API's error when it refuses", async () => {
    const offer: ShopOffer = {
      id: "of1",
      branch: { id: "b1", name: "Main", isActive: true },
      part: null,
      title: "تيل",
      partNumber: null,
      sku: null,
      brand: null,
      syncSourceId: null,
      condition: "new",
      pricePiastres: 85000,
      quantity: 3,
      warrantyDays: 90,
      notes: null,
      status: "active",
      photos: [],
      listing: { isPublic: false, blockers: ["needs_catalog_match"] },
      createdAt: "2026-12-14T00:00:00.000Z",
      updatedAt: "2026-12-14T00:00:00.000Z",
    };
    api.updateOffer.mockRejectedValueOnce(new ApiError(403, "FORBIDDEN", "r1")).mockResolvedValueOnce(offer);
    render(<OfferForm locale="ar" t={ar} orgId="o1" branches={branches} offer={offer} />);
    expect(screen.getByLabelText(/^السعر بالجنيه/)).toHaveValue("850");
    submit(ar.shop.form.editTitle);
    expect(await screen.findByText(ar.errors.FORBIDDEN)).toBeInTheDocument();
    submit(ar.shop.form.editTitle);
    expect(await screen.findByText(ar.shop.form.saved)).toBeInTheDocument();
    expect(api.updateOffer).toHaveBeenLastCalledWith("o1", "of1", expect.objectContaining({ pricePiastres: 85000, quantity: 3, warrantyDays: 90 }));
    expect(router.refresh).toHaveBeenCalled();
  });
});
