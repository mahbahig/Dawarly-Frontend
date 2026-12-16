import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { gotoAr, setLanguage } from "./lang";

// Disputes (platform Phase 3) against e2e/mock-api.mjs. Mediated: the buyer and the
// shop each talk to Dawarly only. Phones ending 1111 own the shop "o1", 9999 are
// admins (2FA accepts 123456); buyer orders and shop orders come from /__test routes.
const API = "http://localhost:4010";

let counter = 0;
const phone = (suffix: string) => `010${String((Date.now() + ++counter * 71) % 1e4).padStart(4, "0")}${suffix}`;
const intl = (local: string) => `+20${local.slice(1)}`;

async function signIn(page: Page, number: string, next: string) {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(number);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function buyerOrder(request: APIRequestContext, buyer: string, status = "delivered"): Promise<{ id: string; subOrderId: string }> {
  return (await (await request.post(`${API}/__test/buyer-orders`, { data: { phone: intl(buyer), status } })).json()).order;
}

async function staff(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, phone("9999"), "/admin/disputes");
  await page.getByRole("button", { name: "Start setup" }).click();
  await page.getByLabel(/^App code/).fill("123456");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Disputes" })).toBeVisible();
  return page;
}

/** Opens a buyer's dispute from the order page and returns its id. */
async function reportAsBuyer(page: Page, orderId: string): Promise<string> {
  await page.goto(`/orders/${orderId}`);
  await page.getByRole("button", { name: "Report a problem" }).click();
  const form = page.getByTestId("report-problem");
  await form.getByLabel("Damaged part").check();
  await form.getByLabel(/^What happened/).fill("The brake pads arrived cracked in two places.");
  await form.getByRole("button", { name: "Send to Dawarly" }).click();
  await expect(page).toHaveURL(/\/disputes\/[0-9a-f-]{36}$/);
  return page.url().split("/").pop()!;
}

test.describe("disputes", () => {
  test("a buyer reports a problem from the order and only Dawarly reads it", async ({ page, request }) => {
    const buyer = phone("2222");
    await signIn(page, buyer, "/orders");
    const pending = await buyerOrder(request, buyer, "pending_shop");
    await page.goto(`/orders/${pending.id}`);
    await expect(page.getByTestId("sub-order")).toBeVisible();
    // Before the shop answers, there is nothing to dispute: the buyer can simply cancel.
    await expect(page.getByRole("button", { name: "Report a problem" })).toHaveCount(0);

    const order = await buyerOrder(request, buyer);
    const id = await reportAsBuyer(page, order.id);
    await expect(page.getByRole("heading", { level: 1, name: "Damaged part" })).toBeVisible();
    await expect(page.getByTestId("dispute-description")).toContainText("cracked in two places");
    await expect(page.getByText("Received").first()).toBeVisible();
    await expect(page.getByTestId("dispute-privacy")).toContainText("El Nour Parts knows a dispute is open, not what you say.");
    expect(await seriousViolations(page)).toEqual([]);

    // The order now links to it instead of offering a second report.
    await page.goto(`/orders/${order.id}`);
    await expect(page.getByTestId("order-disputes").getByRole("link")).toHaveAttribute("href", new RegExp(`/disputes/${id}$`));
    await expect(page.getByRole("button", { name: "Report a problem" })).toHaveCount(0);
    await page.goto("/disputes");
    await expect(page.getByTestId("dispute-item")).toHaveCount(1);
  });

  test("staff write to one side or keep a note; asking the buyer puts their answer first", async ({ page, request, browser }) => {
    const buyer = phone("2222");
    await signIn(page, buyer, "/orders");
    const id = await reportAsBuyer(page, (await buyerOrder(request, buyer)).id);

    const admin = await staff(browser);
    await admin.goto(`/admin/disputes/${id}`);
    await expect(admin.getByTestId("dispute-description")).toContainText("cracked");
    const composer = admin.getByTestId("staff-composer");
    // Written to the side that opened it by default; an internal note turns the box amber and names itself.
    await expect(composer).toHaveAttribute("data-audience", "buyer");
    await composer.getByText("Internal note").click();
    await expect(composer).toHaveAttribute("data-audience", "staff");
    await composer.getByLabel(/^Message/).fill("Shop had two similar complaints this month.");
    await composer.getByRole("button", { name: "Add internal note" }).click();
    await expect(admin.getByTestId("dispute-thread")).toContainText("two similar complaints");
    await composer.getByText("Buyer", { exact: true }).click();
    await composer.getByLabel(/^Message/).fill("Please send a photo of the pads.");
    await composer.getByRole("button", { name: "Send to buyer" }).click();
    await expect(admin.getByTestId("dispute-thread")).toContainText("Please send a photo");
    await admin.getByRole("form", { name: "Manage" }).getByLabel(/^Status/).selectOption("awaiting_party");
    await admin.getByRole("form", { name: "Manage" }).getByRole("button", { name: "Save" }).click();
    await expect(admin.getByText("Waiting for a party").first()).toBeVisible();
    expect(await seriousViolations(admin)).toEqual([]);

    await page.reload();
    await expect(page.getByTestId("dispute-thread")).toContainText("Please send a photo of the pads.");
    await expect(page.getByTestId("dispute-thread")).not.toContainText("similar complaints");
    const reply = page.getByTestId("dispute-reply");
    await expect(reply.getByRole("heading", { name: "Dawarly is waiting for your answer" })).toBeVisible();
    await reply.getByLabel(/^Message to Dawarly/).fill("Photo sent on WhatsApp.");
    await reply.getByRole("button", { name: "Send to Dawarly" }).click();
    await expect(page.getByText("Being reviewed").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Dawarly is waiting for your answer" })).toHaveCount(0);
  });

  test("a decision with money only asks for a ledger adjustment; both sides read the outcome", async ({ page, request, browser }) => {
    const buyer = phone("2222");
    await signIn(page, buyer, "/orders");
    const id = await reportAsBuyer(page, (await buyerOrder(request, buyer)).id);

    const admin = await staff(browser);
    await admin.goto(`/admin/disputes/${id}`);
    const decide = admin.getByTestId("decide-form");
    await decide.getByLabel(/^What was decided/).selectOption("refund_buyer");
    await decide.getByLabel(/^Summary for the buyer and the shop/).fill("The pads were damaged before pickup. The shop covers the refund.");
    await decide.getByLabel("Charge the shop").check();
    await expect(decide.getByText(/No balance changes until a second admin approves it/)).toBeVisible();
    await decide.getByLabel(/^Amount/).fill("840");
    await decide.getByRole("button", { name: "Resolve" }).click();
    const dialog = admin.getByRole("dialog");
    await expect(dialog).toContainText("840");
    await expect(dialog).toContainText("will wait for a second admin");
    await dialog.getByRole("button", { name: "Send decision" }).click();
    await expect(admin.getByTestId("dispute-adjustment")).toContainText("waiting for a second admin");
    await expect(admin.getByTestId("staff-composer")).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId("dispute-decision")).toContainText("Buyer refunded");
    await expect(page.getByTestId("dispute-decision")).toContainText("The shop covers the refund.");
    await expect(page.getByTestId("dispute-reply")).toHaveCount(0);
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("a shop reports a refused delivery from its order, in Arabic, without overflow", async ({ page, request }) => {
    const owner = phone("1111");
    await signIn(page, owner, "/shop");
    await expect(page).toHaveURL(/\/shop$/);
    const sub = (await (await request.post(`${API}/__test/shop-orders`, { data: { phone: intl(owner) } })).json()).subOrder as { id: string };
    await page.goto(`/shop/o1/orders/${sub.id}`);
    await page.getByRole("button", { name: "Confirm and get ready for the rider" }).click();
    await expect(page.getByText("Confirmed").first()).toBeVisible();
    await page.getByRole("button", { name: "Report a problem with this order" }).click();
    const form = page.getByTestId("report-problem");
    await form.getByLabel("Delivery refused").check();
    await form.getByLabel(/^What happened/).fill("The buyer refused the parts at the door.");
    await form.getByRole("button", { name: "Send to Dawarly" }).click();
    await expect(page).toHaveURL(/\/shop\/o1\/disputes\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId("dispute-privacy")).toContainText("The buyer knows a dispute is open");

    await page.goto("/shop/o1/disputes");
    await expect(page.getByTestId("dispute-item")).toHaveCount(1);
    await gotoAr(page, "/shop/o1/disputes");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "النزاعات" })).toBeVisible();
    await page.getByTestId("dispute-item").getByRole("link").click();
    // The list shows the same problem name and title: wait for the dispute itself.
    await expect(page).toHaveURL(/\/shop\/o1\/disputes\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId("dispute-privacy")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "رفض الاستلام" })).toBeVisible();
    await expect(page).toHaveTitle(/النزاعات/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("someone else's dispute is not found", async ({ page, request }) => {
    const buyer = phone("2222");
    await signIn(page, buyer, "/orders");
    const id = await reportAsBuyer(page, (await buyerOrder(request, buyer)).id);
    const other = await (await page.context().browser()!.newContext()).newPage();
    await signIn(other, phone("3333"), "/orders");
    await other.goto(`/disputes/${id}`);
    await expect(other.getByRole("heading", { level: 1 })).toContainText(/not found/i);
  });
});
