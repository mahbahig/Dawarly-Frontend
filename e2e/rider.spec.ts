import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { gotoAr, setLanguage } from "./lang";

// F11 against e2e/mock-api.mjs: phones ending 3333 are active riders. Handover
// codes in the mock: pickup 123456, delivery 654321.
const API = "http://localhost:4010";

let counter = 0;
// One digit per parallel worker, then a per-worker counter (seeded by the clock), so workers never share a rider.
const seed = Math.floor(Date.now() / 1000);
const riderPhone = () => `012${test.info().parallelIndex % 10}${String((seed + ++counter) % 1000).padStart(3, "0")}3333`;
const intl = (local: string) => `+20${local.slice(1)}`;
const control = (request: APIRequestContext, path: string, data: Record<string, unknown>) => request.post(`${API}/__test/${path}`, { data });

test.use({ geolocation: { latitude: 31.2156, longitude: 29.9553 }, permissions: ["geolocation"] });

async function signIn(page: Page, number: string, next = "/rider") {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(number);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

async function goOnline(page: Page) {
  await expect(page.getByTestId("rider-offline")).toBeVisible();
  await page.getByRole("button", { name: "Go online" }).click();
  await expect(page.getByTestId("rider-waiting")).toBeVisible();
}

/** Offers a job and waits for the ticket to arrive by itself (no reload). */
async function offer(page: Page, request: APIRequestContext, phone: string, data: Record<string, unknown> = {}) {
  await control(request, "rider/offer", { phone: intl(phone), ...data });
  const ticket = page.getByTestId("offer-ticket");
  await expect(ticket).toBeVisible({ timeout: 10_000 });
  return ticket;
}

test.describe("rider app", () => {
  test("go online, accept an offer, pick up and deliver; the buyer's details go with the job", async ({ page, request }) => {
    const phone = riderPhone();
    await signIn(page, phone);
    await expect(page.getByText(/Going offline deletes it/)).toBeVisible();
    const policy = (await page.request.get("/rider")).headers()["permissions-policy"];
    expect(policy).toContain("geolocation=(self)");
    expect(policy).toContain("camera=()");
    expect(await seriousViolations(page)).toEqual([]);
    await goOnline(page);

    // The position reaches the API once online.
    await expect
      .poll(async () => (await (await control(request, "rider/state", { phone: intl(phone) })).json()).location)
      .toEqual({ latitude: 31.2156, longitude: 29.9553 });
    // With location allowed there is no "location is off" note.
    await expect(page.getByText(/Location is off/)).toHaveCount(0);
    const ticket = await offer(page, request, phone);
    await expect(ticket).toContainText("El Nour Parts");
    await expect(ticket).toContainText("Sidi Gaber");
    await expect(ticket).not.toContainText("Mona Adel");
    await expect(page.getByTestId("offer-fee")).toContainText("25");
    await expect(page.getByTestId("offer-seconds")).toHaveText(/\d+ s left/);
    expect(await seriousViolations(page)).toEqual([]);
    await ticket.getByRole("button", { name: "Accept" }).click();

    const job = page.getByTestId("active-job");
    await expect(job).toHaveAttribute("data-step", "shop");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Go to El Nour Parts");
    await expect(job).toContainText("14 Fawzi Moaz St, Smouha");
    await expect(page.getByRole("link", { name: "Call" })).toHaveAttribute("href", "tel:+2035551234");
    await expect(page.getByTestId("job-cash")).toContainText("840");
    expect(await seriousViolations(page)).toEqual([]);

    await page.getByLabel(/^Pickup code from the shop/).fill("111111");
    await page.getByRole("button", { name: "Confirm pickup" }).click();
    await expect(job).toContainText("Wrong code. 4 tries left.");
    await page.getByLabel(/^Pickup code from the shop/).fill("123456");
    await page.getByRole("button", { name: "Confirm pickup" }).click();

    await expect(job).toHaveAttribute("data-step", "buyer");
    await expect(page.getByTestId("buyer-name")).toHaveText("Mona Adel");
    await expect(job).toContainText("Next to the pharmacy");
    await expect(page.getByTestId("job-cash")).toContainText("870");
    await page.getByLabel(/^Buyer's delivery code/).fill("654321");
    await page.getByRole("button", { name: "Confirm delivery" }).click();

    await expect(page.getByTestId("rider-waiting")).toBeVisible();
    await expect(page.getByText("Mona Adel")).toHaveCount(0);
    await page.reload();
    await expect(page.getByText("Mona Adel")).toHaveCount(0);

    await page.getByRole("link", { name: "Wallet" }).click();
    await expect(page).toHaveURL(/\/rider\/wallet$/);
    await expect(page.getByTestId("wallet-held")).toContainText("870");
    await expect(page.getByTestId("wallet-today")).toContainText("1 delivered");
    await expect(page.getByTestId("wallet-jobs")).toContainText("Delivered");
    await expect(page.locator("body")).not.toContainText("Mona Adel");
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("the buyer refuses: the rider takes the part back to the shop", async ({ page, request }) => {
    const phone = riderPhone();
    await signIn(page, phone);
    await goOnline(page);
    await (await offer(page, request, phone)).getByRole("button", { name: "Accept" }).click();
    await page.getByLabel(/^Pickup code from the shop/).fill("123456");
    await page.getByRole("button", { name: "Confirm pickup" }).click();
    await expect(page.getByTestId("active-job")).toHaveAttribute("data-step", "buyer");

    await page.getByRole("button", { name: "The buyer refuses the part" }).click();
    const form = page.getByTestId("refuse-form");
    await form.getByLabel(/^Why the buyer refuses/).fill("The part does not fit the car");
    await form.getByLabel(/^Buyer's delivery code/).fill("654321");
    await form.getByRole("button", { name: "Confirm refusal" }).click();

    const job = page.getByTestId("active-job");
    await expect(job).toHaveAttribute("data-step", "return");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Take the part back to El Nour Parts");
    await expect(page.getByText("Mona Adel")).toHaveCount(0);
  });

  test("an offer that runs out disappears; one another rider took says so", async ({ page, request }) => {
    const phone = riderPhone();
    await signIn(page, phone);
    await goOnline(page);
    await offer(page, request, phone, { seconds: 8 });
    await expect(page.getByTestId("offer-ticket")).toHaveCount(0, { timeout: 15_000 });
    await expect(page.getByTestId("rider-waiting")).toBeVisible();

    const ticket = await offer(page, request, phone);
    await control(request, "rider/take", { phone: intl(phone) });
    await ticket.getByRole("button", { name: "Accept" }).click();
    await expect(page.getByText("Another rider took this job.")).toBeVisible();
    await expect(page.getByTestId("offer-ticket")).toHaveCount(0);
  });

  test("going offline stops offers", async ({ page }) => {
    await signIn(page, riderPhone());
    await goOnline(page);
    await page.getByRole("button", { name: "Go offline" }).click();
    await expect(page.getByTestId("rider-offline")).toBeVisible();
  });

  test("the wallet lists settlements", async ({ page, request }) => {
    const phone = riderPhone();
    await control(request, "rider/settlement", { phone: intl(phone), cash: 87000, paid: 86500, status: "approved" });
    await signIn(page, phone, "/rider/wallet");
    await expect(page.getByText("You handed over")).toContainText("870");
    await expect(page.getByText("You were paid")).toContainText("865");
    await expect(page.getByText("Done", { exact: true })).toBeVisible();
  });

  test("someone who is not a rider is told where to apply", async ({ page }) => {
    await signIn(page, `010${String(Date.now() % 1e4).padStart(4, "0")}2222`, "/rider");
    await expect(page.getByTestId("not-rider")).toBeVisible();
    await expect(page.getByRole("link", { name: "Apply as a rider" })).toHaveAttribute("href", /#riders$/);
    await page.goto("/rider/wallet");
    await expect(page.getByTestId("not-rider")).toBeVisible();
  });

  test("Arabic, right to left on a phone, without overflow", async ({ page, request }) => {
    const phone = riderPhone();
    await signIn(page, phone);
    await gotoAr(page, "/rider");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByRole("button", { name: "اتصل الآن" }).click();
    await expect(page.getByTestId("rider-waiting")).toBeVisible();
    const ticket = await offer(page, request, phone);
    await expect(ticket).toContainText("تكسب");
    let overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(await seriousViolations(page)).toEqual([]);
    await ticket.getByRole("button", { name: "اقبل" }).click();
    await expect(page.getByTestId("active-job")).toHaveAttribute("data-step", "shop");
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(await seriousViolations(page)).toEqual([]);
  });
});
