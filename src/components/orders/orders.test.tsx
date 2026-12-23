import { fireEvent, render as rtlRender, screen, waitFor, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { en } from "@/lib/i18n/messages/en";
import type { Cart } from "@/lib/orders/schemas";
import { CartView } from "./CartView";
import { CheckoutForm } from "./CheckoutForm";

/** These tests show the English UI (URLs never carry the language). */
const render = (ui: ReactElement) => rtlRender(<LocaleProvider locale="en">{ui}</LocaleProvider>);

const router = { push: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useParams: () => ({ locale: "en" }), useRouter: () => router }));

const api = vi.hoisted(() => ({ setCartItem: vi.fn(), removeCartItem: vi.fn(), placeOrder: vi.fn(), cancelSubOrder: vi.fn() }));
vi.mock("@/lib/orders/api", () => api);

const item = (offerId: string, shop: string, area: string, over: Partial<Cart["items"][number]> = {}): Cart["items"][number] => ({
  offerId,
  quantity: 1,
  title: `Part from ${shop}`,
  problem: null,
  offer: {
    partId: "p1",
    condition: "new",
    pricePiastres: 25000,
    availableQuantity: 4,
    warrantyDays: 0,
    photo: null,
    shop: { id: `s-${shop}`, name: shop },
    branch: { id: `b-${shop}`, area },
  },
  lineTotalPiastres: 25000,
  ...over,
});

/** Two shops; the amounts are the API's and deliberately not sums the browser could compute. */
const twoShops: Cart = {
  items: [item("o1", "El Nour", "Sidi Gaber"), item("o2", "Miami Motors", "Miami")],
  groups: [
    { shop: { id: "s-El Nour", name: "El Nour" }, branch: { id: "b-El Nour", area: "Sidi Gaber" }, offerIds: ["o1"], itemsPiastres: 25000, deliveryFeePiastres: 3000, totalPiastres: 28000 },
    { shop: { id: "s-Miami Motors", name: "Miami Motors" }, branch: { id: "b-Miami Motors", area: "Miami" }, offerIds: ["o2"], itemsPiastres: 25000, deliveryFeePiastres: 3000, totalPiastres: 28000 },
  ],
  totals: { itemsPiastres: 50000, deliveryPiastres: 6000, totalPiastres: 123456, pickupPoints: 2 },
  fulfilment: { methods: ["delivery"], pickupTotalPiastres: 50000 },
  canCheckout: true,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("CartView", () => {
  it("groups items by shop with each shop's delivery fee, and shows the API's total as is", () => {
    render(<CartView locale="en" t={en} initial={twoShops} />);
    const groups = screen.getAllByTestId("cart-group");
    expect(groups).toHaveLength(2);
    expect(groups[0]).toHaveTextContent("From El Nour · Sidi Gaber");
    expect(within(groups[0]).getAllByTestId("cart-item")).toHaveLength(1);
    expect(groups[1]).toHaveTextContent("Miami Motors");
    expect(groups[0]).toHaveTextContent("EGP 30");
    // The total is whatever the API says, not a sum made here.
    expect(screen.getByTestId("cart-total")).toHaveTextContent("EGP 1,234.56");
    expect(screen.getByText(en.cart.splitNote)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: en.cart.checkout })).toHaveAttribute("href", "/checkout");
  });

  it("puts items with a problem first and blocks checkout", () => {
    const cart: Cart = {
      ...twoShops,
      items: [item("o1", "El Nour", "Sidi Gaber"), item("gone", "Old shop", "Mex", { problem: "unavailable", offer: null, lineTotalPiastres: null })],
      groups: [twoShops.groups[0]],
      canCheckout: false,
    };
    render(<CartView locale="en" t={en} initial={cart} />);
    expect(screen.getByText(en.cart.problemUnavailable)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: en.cart.checkout })).toBeNull();
  });

  it("shows the cart the API returns after a change", async () => {
    api.removeCartItem.mockResolvedValue({ ...twoShops, items: [twoShops.items[0]], groups: [twoShops.groups[0]], totals: { itemsPiastres: 25000, deliveryPiastres: 3000, totalPiastres: 28000, pickupPoints: 1 } });
    render(<CartView locale="en" t={en} initial={twoShops} />);
    await userEvent.click(within(screen.getAllByTestId("cart-group")[1]).getByRole("button", { name: en.cart.remove }));
    await waitFor(() => expect(screen.getAllByTestId("cart-group")).toHaveLength(1));
    expect(api.removeCartItem).toHaveBeenCalledWith("o2");
    expect(screen.getByTestId("cart-total")).toHaveTextContent("EGP 280");
  });

  it("an empty cart points to search", () => {
    render(<CartView locale="en" t={en} initial={{ ...twoShops, items: [], groups: [], canCheckout: false }} />);
    expect(screen.getByText(en.cart.empty)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: en.cart.browse })).toHaveAttribute("href", "/search");
  });
});

async function fillDelivery() {
  await userEvent.type(screen.getByLabelText(new RegExp(en.checkout.contactName)), "Mona Adel");
  await userEvent.selectOptions(screen.getByLabelText(new RegExp(en.checkout.area)), "Smouha");
  await userEvent.type(screen.getByLabelText(new RegExp(`^${en.checkout.addressLine}`)), "14 Victor Emmanuel St");
}
const submit = () => fireEvent.submit(screen.getByRole("form", { name: en.checkout.title }));

describe("CheckoutForm", () => {
  it("checks the form before sending anything", async () => {
    render(<CheckoutForm locale="en" t={en} cart={twoShops} defaultPhone="0101234" />);
    submit();
    expect(await screen.findByText(en.checkout.errors.summary)).toBeInTheDocument();
    expect(screen.getByText(en.checkout.errors.contactName)).toBeInTheDocument();
    expect(screen.getByText(en.checkout.errors.contactPhone)).toBeInTheDocument();
    expect(api.placeOrder).not.toHaveBeenCalled();
  });

  it("sends the API's total and a normalised phone, then opens the order", async () => {
    api.placeOrder.mockResolvedValue({ id: "order-1" });
    render(<CheckoutForm locale="en" t={en} cart={twoShops} defaultPhone="010 1234 5678" />);
    await fillDelivery();
    submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/orders/order-1?placed=1"));
    const [request, key] = api.placeOrder.mock.calls[0];
    expect(request).toMatchObject({
      expectedTotalPiastres: 123456,
      reference: null,
      delivery: { contactName: "Mona Adel", contactPhone: "+201012345678", area: "Smouha", addressLine: "14 Victor Emmanuel St", landmark: null },
    });
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("a retry after a lost response reuses the key, so the API returns the same order", async () => {
    api.placeOrder.mockRejectedValueOnce(new ApiError(0, "NETWORK_ERROR", null)).mockResolvedValueOnce({ id: "order-1" });
    render(<CheckoutForm locale="en" t={en} cart={twoShops} defaultPhone="01012345678" />);
    await fillDelivery();
    submit();
    expect(await screen.findByText(en.errors.NETWORK_ERROR)).toBeInTheDocument();
    submit();
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(api.placeOrder.mock.calls[1][1]).toBe(api.placeOrder.mock.calls[0][1]);
  });

  it("a double click sends one request", async () => {
    let resolve: (value: unknown) => void = () => {};
    api.placeOrder.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<CheckoutForm locale="en" t={en} cart={twoShops} defaultPhone="01012345678" />);
    await fillDelivery();
    submit();
    submit();
    await waitFor(() => expect(api.placeOrder).toHaveBeenCalledTimes(1));
    resolve({ id: "order-1" });
    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1));
  });

  it("a price change shows the new total, reloads the cart and needs a new confirmation with a new key", async () => {
    api.placeOrder
      .mockRejectedValueOnce(new ApiError(409, "PRICE_CHANGED", "r1", [{ path: "expectedTotalPiastres", issue: "total changed", totalPiastres: 130000 }]))
      .mockResolvedValueOnce({ id: "order-2" });
    render(<CheckoutForm locale="en" t={en} cart={twoShops} defaultPhone="01012345678" />);
    await fillDelivery();
    submit();
    expect(await screen.findByText(/The new total is EGP 1,300\./)).toBeInTheDocument();
    expect(router.refresh).toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/orders/order-2?placed=1"));
    expect(api.placeOrder.mock.calls[1][1]).not.toBe(api.placeOrder.mock.calls[0][1]);
  });

  it("lost stock sends the buyer back to the cart", async () => {
    api.placeOrder.mockRejectedValueOnce(new ApiError(409, "CART_CHANGED", "r1", [{ offerId: "o1", problem: "unavailable", available: 0 }]));
    render(<CheckoutForm locale="en" t={en} cart={twoShops} defaultPhone="01012345678" />);
    await fillDelivery();
    submit();
    expect(await screen.findByText(en.checkout.cartChanged)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: en.checkout.backToCart })).toHaveAttribute("href", "/cart");
  });
});

/** B22: the same two shops when the API offers pickup only (the default). */
const pickupOnly: Cart = { ...twoShops, fulfilment: { methods: ["pickup"], pickupTotalPiastres: 50000 } };

describe("pickup (B22)", () => {
  it("the cart shows no delivery fee and the API's pickup total", () => {
    render(<CartView locale="en" t={en} initial={pickupOnly} />);
    expect(screen.queryByText(en.cart.deliveryFee)).toBeNull();
    expect(screen.getByTestId("cart-total")).toHaveTextContent("EGP 500");
    expect(screen.getByText(en.cart.pickupNote)).toBeInTheDocument();
  });

  it("checkout asks only who will collect, and sends pickup with the pickup total", async () => {
    api.placeOrder.mockResolvedValue({ id: "order-9" });
    render(<CheckoutForm locale="en" t={en} cart={pickupOnly} defaultPhone="01012345678" />);
    expect(screen.queryByLabelText(new RegExp(en.checkout.area))).toBeNull();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.getByText(en.checkout.payAtShop)).toBeInTheDocument();
    expect(screen.getByTestId("checkout-total")).toHaveTextContent("EGP 500");
    await userEvent.type(screen.getByLabelText(new RegExp(en.checkout.contactName)), "Hassan Garage");
    submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/orders/order-9?placed=1"));
    const [request] = api.placeOrder.mock.calls[0];
    expect(request).toEqual({ pickup: { contactName: "Hassan Garage", contactPhone: "+201012345678" }, reference: null, expectedTotalPiastres: 50000 });
  });

  it("when delivery is also offered, the buyer can switch to it", async () => {
    api.placeOrder.mockResolvedValue({ id: "order-10" });
    render(<CheckoutForm locale="en" t={en} cart={{ ...twoShops, fulfilment: { methods: ["pickup", "delivery"], pickupTotalPiastres: 50000 } }} defaultPhone="01012345678" />);
    await userEvent.click(screen.getByLabelText(en.checkout.methodDelivery));
    await fillDelivery();
    submit();
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(api.placeOrder.mock.calls[0][0]).toMatchObject({ expectedTotalPiastres: 123456, delivery: { area: "Smouha" } });
  });
});
