import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { gotoAr, gotoEn } from "./lang";
import { testPhone } from "./phones";

// F9 against e2e/mock-api.mjs: phones ending in 1111 own the pending shop "o1";
// its incoming orders are kept per phone and made with test routes under /__test.
const API = "http://localhost:4010";

const ownerPhone = () => testPhone("1111");
const buyerPhone = () => testPhone("2222", "011");
const intl = (phone: string) => `+20${phone.slice(1)}`;

async function signIn(page: Page, phone: string, next: string) {
  await gotoEn(page, `/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

async function newOrder(request: APIRequestContext, phone: string, title?: string, fulfilment?: "pickup"): Promise<{ id: string }> {
  const res = await request.post(`${API}/__test/shop-orders`, { data: { phone: intl(phone), title, fulfilment } });
  return (await res.json()).subOrder;
}

async function moveJob(request: APIRequestContext, phone: string, subOrderId: string, kind: "delivery" | "return", status: string) {
  await request.post(`${API}/__test/shop-orders/${subOrderId}/job`, { data: { phone: intl(phone), kind, status } });
}

test.describe("shop orders", () => {
  test("an owner confirms an order, then gives the rider the pickup code", async ({ page, request }) => {
    const phone = ownerPhone();
    await signIn(page, phone, "/shop");
    const sub = await newOrder(request, phone);

    await page.goto("/shop/o1");
    await expect(page.getByTestId("shop-figures").locator("> *").filter({ hasText: "Orders waiting for you" })).toContainText("1");
    await page.getByRole("link", { name: /Orders waiting for you/ }).click();
    await expect(page).toHaveURL(/\/shop\/o1\/orders$/);
    await expect(page.getByText("1 new orders waiting for you")).toBeVisible();
    await expect(page.getByTestId("shop-order").filter({ visible: true })).toHaveCount(1);
    expect(await seriousViolations(page)).toEqual([]);

    await page.getByTestId("shop-order").filter({ visible: true }).getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`/shop/o1/orders/${sub.id}$`));
    await expect(page.getByText("Waiting for you").first()).toBeVisible();
    await expect(page.getByTestId("shop-order-lines")).toContainText("Front brake pads");
    await expect(page.getByTestId("shop-receives")).toContainText("840");
    await expect(page.getByText(/name, phone and address stay private/)).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);

    await page.getByRole("button", { name: "Confirm and get ready for the rider" }).click();
    await expect(page.getByText("Preparing").first()).toBeVisible();
    await expect(page.getByText("We are finding a rider.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Confirm and get ready for the rider" })).toHaveCount(0);

    await moveJob(request, phone, sub.id, "delivery", "assigned");
    await page.reload();
    await expect(page.getByTestId("pickup-code")).toContainText("731406");
    await expect(page.getByText("Rider: motorcycle")).toBeVisible();

    // Nothing is left to confirm.
    await page.goto("/shop/o1/orders");
    await expect(page.getByText("Nothing is waiting for you.")).toBeVisible();
    await page.getByRole("link", { name: "All" }).click();
    await expect(page.getByTestId("shop-order").filter({ visible: true })).toContainText("Rider on the way");
  });

  test("pickup (B22): the owner sees who collects, prepares, marks ready, and hands over against the code", async ({ page, request }) => {
    const phone = ownerPhone();
    await signIn(page, phone, "/shop");
    const sub = await newOrder(request, phone, "Front brake pads", "pickup");
    await page.goto(`/shop/o1/orders/${sub.id}`);
    await expect(page.getByTestId("pickup-customer")).toContainText("Hassan Garage");
    await expect(page.getByTestId("pickup-customer").getByRole("link", { name: "Call" })).toHaveAttribute("href", "tel:+201012345678");
    await expect(page.getByText(/name and number the buyer gave for collection/)).toBeVisible();

    await page.getByRole("button", { name: "Confirm and prepare" }).click();
    await expect(page.getByText("Preparing").first()).toBeVisible();
    await page.getByRole("button", { name: "Mark ready to collect" }).click();
    const handOver = page.getByRole("form", { name: "Hand over to the buyer" });
    await expect(handOver).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);

    await handOver.getByLabel(/Pickup code/).fill("111111");
    await handOver.getByRole("button", { name: "Confirm handover" }).click();
    await expect(handOver.getByText("Wrong code. 4 tries left.")).toBeVisible();
    await handOver.getByLabel(/Pickup code/).fill("482 913");
    await handOver.getByRole("button", { name: "Confirm handover" }).click();
    await expect(page.getByText("Handed over. The order is closed.")).toBeVisible();
    await expect(page.getByText("Collected").first()).toBeVisible();
    await expect(page.getByRole("form", { name: "Hand over to the buyer" })).toHaveCount(0);

    // The counter's tabs: nothing left preparing or ready.
    await page.goto("/shop/o1/orders?status=ready");
    await expect(page.getByText("No orders waiting for the buyer.")).toBeVisible();
  });

  test("an owner rejects an order with a reason", async ({ page, request }) => {
    const phone = ownerPhone();
    await signIn(page, phone, "/shop");
    const sub = await newOrder(request, phone);
    await page.goto(`/shop/o1/orders/${sub.id}`);
    await page.getByRole("button", { name: "Reject order" }).click();
    await page.getByRole("radio", { name: "The part is damaged" }).check();
    await page.getByLabel("Note (optional)").fill("Cracked housing");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Rejected").first()).toBeVisible();
    await expect(page.getByText("Closed by you")).toBeVisible();
    await expect(page.getByText("The part is damaged · Cracked housing")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reject order" })).toHaveCount(0);
  });

  test("new orders are pushed live (SSE): no reload, a toast, well inside the fallback poll", async ({ page, request }) => {
    const phone = ownerPhone();
    await signIn(page, phone, "/shop");
    await page.goto("/shop/o1/orders");
    await expect(page.getByText("Nothing is waiting for you.")).toBeVisible();
    await expect(page.getByTestId("live-status")).toHaveAttribute("data-connected", "true");
    await newOrder(request, phone, "Oil filter");
    // The fallback poll runs every 20 s; only the pushed event can be this quick.
    await expect(page.getByTestId("shop-order").filter({ visible: true })).toContainText("Oil filter", { timeout: 8_000 });
    await expect(page.getByText(/^New order /)).toBeVisible();
  });

  test("a refused part comes back and the owner records it", async ({ page, request }) => {
    const phone = ownerPhone();
    await signIn(page, phone, "/shop");
    const sub = await newOrder(request, phone);
    await page.goto(`/shop/o1/orders/${sub.id}`);
    await page.getByRole("button", { name: "Confirm and get ready for the rider" }).click();
    await expect(page.getByText("We are finding a rider.")).toBeVisible();
    await moveJob(request, phone, sub.id, "return", "assigned");
    await page.reload();
    await expect(page.getByRole("heading", { name: "A return is on its way to you" })).toBeVisible();
    await page.getByRole("button", { name: "I received the return" }).click();
    await expect(page.getByText("Return recorded.")).toBeVisible();
  });

  test("Arabic: the orders read right to left, and a buyer cannot open them", async ({ page, request }) => {
    const phone = ownerPhone();
    await signIn(page, phone, "/shop");
    const sub = await newOrder(request, phone);
    await gotoAr(page, `/shop/o1/orders/${sub.id}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("button", { name: "تأكيد وتجهيز للمندوب" })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    for (const path of ["/shop/o1/orders", `/shop/o1/orders/${sub.id}`]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
    }

    await page.context().clearCookies();
    await signIn(page, buyerPhone(), "/shop");
    for (const path of ["/shop/o1/orders", `/shop/o1/orders/${sub.id}`]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    }
  });
});
