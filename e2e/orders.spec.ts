import { gotoEn, gotoAr } from "./lang";
import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";

// F7 against e2e/mock-api.mjs: carts and orders per phone, checkout with idempotency
// keys and price checks, test routes under /__test.
const API = "http://localhost:4010";
const PADS = "/parts/01934f4e-0000-7000-8000-000000000020";
const NEW_PADS = "01934f4e-0000-7000-8000-000000000040";

let counter = 0;
function newPhone() {
  counter += 1;
  return `0105${String(Date.now() % 1e6).padStart(6, "0")}${counter % 10}`.slice(0, 11);
}

/** Signs a new buyer in and returns their phone (E.164, as the API stores it). */
async function signIn(page: Page, path: string): Promise<string> {
  const phone = newPhone();
  await gotoEn(page, `/login?next=${encodeURIComponent(path)}`);
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${path.replace(/[?]/g, "\\?")}$`));
  return phone;
}

/** Adds the first offer (El Nour, new) to the cart from the part page. */
async function addNewPads(page: Page) {
  await page.goto(PADS);
  const offer = page.getByTestId("offer").filter({ hasText: "El Nour Parts" });
  await offer.getByRole("button", { name: "Add to cart" }).click();
  await expect(offer.getByText("Added to your cart.")).toBeVisible();
}

async function fillDelivery(page: Page) {
  await page.getByLabel(/^Name/).fill("Mona Adel");
  await page.getByLabel(/^Area/).selectOption("Smouha");
  await page.getByLabel(/^Address/).fill("14 Victor Emmanuel St, flat 3");
}

test.describe("cart, checkout and orders", () => {
  test("from a part page to a placed order, split by shop", async ({ page }) => {
    // Signed out: adding goes through sign-in and back to the part.
    await gotoEn(page, PADS);
    await page.getByTestId("offer").first().getByRole("button", { name: "Add to cart" }).click();
    await expect(page).toHaveURL(/\/login\?next=/);
    await page.getByLabel(/^Mobile number/).fill(newPhone());
    await page.getByLabel(/^Password/).fill("secret-pass");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(new RegExp(`${PADS}$`));

    await addNewPads(page);
    const used = page.getByTestId("offer").filter({ hasText: "Miami Motors" });
    await used.getByRole("button", { name: "Add to cart" }).click();
    await expect(used.getByText("Added to your cart.")).toBeVisible();

    await used.getByRole("link", { name: "View cart" }).click();
    await expect(page).toHaveURL(/\/cart$/);
    const groups = page.getByTestId("cart-group");
    await expect(groups).toHaveCount(2);
    await expect(groups.first()).toContainText("From El Nour Parts · Sidi Gaber");
    await expect(page.getByTestId("cart-total")).toHaveText("EGP 1,330.50");
    expect(await seriousViolations(page)).toEqual([]);

    await page.getByRole("link", { name: "Go to checkout" }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByTestId("checkout-total")).toHaveText("EGP 1,330.50");
    expect(await seriousViolations(page)).toEqual([]);
    await fillDelivery(page);
    await page.getByRole("button", { name: "Place order" }).click();

    await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}\?placed=1$/);
    await expect(page.getByText("Order placed")).toBeVisible();
    await expect(page.getByTestId("sub-order")).toHaveCount(2);
    await expect(page.getByTestId("sub-order").first()).toContainText("Waiting for the shop");
    await expect(page.getByTestId("order-total")).toHaveText("EGP 1,330.50");
    expect(await seriousViolations(page)).toEqual([]);

    await page.goto("/orders");
    await expect(page.getByTestId("order")).toHaveCount(1);
    // The cart is empty after checkout.
    await page.goto("/cart");
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
  });

  test("a double click places one order", async ({ page }) => {
    await signIn(page, PADS);
    await addNewPads(page);
    await page.goto("/checkout");
    await fillDelivery(page);
    await page.getByRole("button", { name: "Place order" }).dblclick();
    await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}\?placed=1$/);
    await page.goto("/orders");
    await expect(page.getByTestId("order")).toHaveCount(1);
  });

  test("a price change is shown and needs confirming again", async ({ page, request }) => {
    const phone = await signIn(page, PADS);
    await addNewPads(page);
    await page.goto("/checkout");
    await expect(page.getByTestId("checkout-total")).toHaveText("EGP 880");
    // The shop raises the price while the buyer is on the checkout page (for this buyer only in the mock).
    await request.post(`${API}/__test/offers/${NEW_PADS}/price`, { data: { phone: `+20${phone.slice(1)}`, pricePiastres: 90000 } });
    await fillDelivery(page);
    await page.getByRole("button", { name: "Place order" }).click();
    // Intl puts a no-break space between the currency and the amount.
    await expect(page.getByText(/Prices changed since you looked\. The new total is EGP\s930\./)).toBeVisible();
    await expect(page.getByTestId("checkout-total")).toHaveText("EGP 930");
    await expect(page).toHaveURL(/\/checkout$/);
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}\?placed=1$/);
    await expect(page.getByTestId("order-total")).toHaveText("EGP 930");
  });

  test("someone else's order is not found, and shows nothing of it", async ({ browser }) => {
    const owner = await browser.newPage();
    await signIn(owner, PADS);
    await addNewPads(owner);
    await owner.goto("/checkout");
    await fillDelivery(owner);
    await owner.getByRole("button", { name: "Place order" }).click();
    await expect(owner).toHaveURL(/\/orders\/[0-9a-f-]{36}\?placed=1$/);
    const orderPath = new URL(owner.url()).pathname;

    const stranger = await browser.newPage();
    await signIn(stranger, "/orders");
    await stranger.goto(orderPath);
    await expect(stranger.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(stranger.getByText("Mona Adel")).toHaveCount(0);
    await expect(stranger.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await owner.close();
    await stranger.close();
  });

  test("the delivery code shows while the rider is on the way; a waiting order can be cancelled", async ({ page, request }) => {
    await signIn(page, PADS);
    await addNewPads(page);
    await page.goto("/checkout");
    await fillDelivery(page);
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}\?placed=1$/);
    const orderId = new URL(page.url()).pathname.split("/").pop();

    // Cancel needs a reason, then the sub-order shows as cancelled by the buyer.
    await page.getByRole("button", { name: "Cancel this shop's part" }).click();
    await page.getByLabel("I found it elsewhere").check();
    await page.getByRole("button", { name: "Cancel it" }).click();
    await expect(page.getByTestId("sub-order")).toContainText("Cancelled by you · I found it elsewhere");
    await expect(page.getByRole("button", { name: "Cancel this shop's part" })).toHaveCount(0);

    await request.post(`${API}/__test/orders/${orderId}/status`, { data: { status: "picked_up" } });
    await page.reload();
    await expect(page.getByTestId("delivery-code")).toContainText("482913");
    await expect(page.getByTestId("sub-order")).toContainText("Rider on the way");
  });

  test("Arabic: cart and checkout read right to left with Arabic labels", async ({ page }) => {
    await signIn(page, PADS);
    await addNewPads(page);
    await gotoAr(page, "/cart");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "سلة المشتريات" })).toBeVisible();
    await page.getByRole("link", { name: "إتمام الطلب" }).click();
    await expect(page.getByRole("button", { name: "تأكيد الطلب" })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("cart, checkout and orders need a session", async ({ page }) => {
    for (const path of ["/cart", "/checkout", "/orders"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?next=/);
    }
  });
});
