import { gotoEn, gotoAr } from "./lang";
import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";

// F8 against e2e/mock-api.mjs: phones ending in 1111 own the pending shop "o1";
// its offers are kept per phone.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

let counter = 0;
const ownerPhone = () => `010${String((Date.now() + ++counter * 7) % 1e4).padStart(4, "0")}1111`;
const buyerPhone = () => `0107${String((Date.now() + ++counter) % 1e7).padStart(7, "0")}`;

async function signIn(page: Page, phone: string, next: string) {
  await gotoEn(page, `/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

test.describe("shop dashboard", () => {
  test("an owner adds an offer, sees why buyers cannot see it, adds a photo, archives and restores it", async ({ page }) => {
    await signIn(page, ownerPhone(), "/shop");
    await page.getByRole("link", { name: "Open shop dashboard" }).click();
    await expect(page).toHaveURL(/\/shop\/o1$/);
    await expect(page.getByText(/Your shop is being reviewed/)).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);

    await page.goto("/shop/o1/offers");
    await expect(page.getByText("No offers here.")).toBeVisible();
    await page.getByRole("link", { name: "New offer" }).click();
    await expect(page).toHaveURL(/\/shop\/o1\/offers\/new$/);

    await page.getByLabel(/^Offer title/).fill("Ceramic front pads");
    await page.getByRole("searchbox", { name: "Find a part" }).fill("brake");
    await page.getByRole("button", { name: "Front brake pads" }).click();
    await expect(page.getByTestId("chosen-part")).toContainText("Front brake pads");
    await page.getByLabel(/^Condition/).selectOption("used");
    await page.getByLabel(/^Price in EGP/).fill("420.50");
    await page.getByLabel(/^Quantity available/).fill("2");
    expect(await seriousViolations(page)).toEqual([]);
    await page.getByRole("button", { name: "Add offer" }).click();

    await expect(page).toHaveURL(/\/shop\/o1\/offers\/[0-9a-f-]{36}$/);
    const blockers = page.getByTestId("listing-blockers");
    await expect(blockers).toContainText("The shop is not verified yet");
    await expect(blockers).toContainText("Used and refurbished parts need a photo");
    // Next keeps the previous page mounted but hidden (back/forward cache), so scope to the visible form.
    await expect(page.getByRole("form", { name: "Edit offer" }).getByLabel(/^Price in EGP/)).toHaveValue("420.5");

    await page.locator('input[type="file"]').setInputFiles({ name: "pads.png", mimeType: "image/png", buffer: PIXEL });
    await expect(page.getByTestId("offer-photo")).toHaveCount(1);
    await expect(blockers).not.toContainText("need a photo");

    await page.getByRole("button", { name: "Out of stock" }).click();
    await expect(blockers).toContainText("Quantity is zero");
    await page.getByRole("button", { name: "Archive offer" }).click();
    await expect(blockers).toContainText("The offer is archived");

    await page.goto("/shop/o1/offers?status=archived");
    await expect(page.getByTestId("shop-offer").filter({ visible: true })).toHaveCount(1);
    await page.getByRole("link", { name: "Ceramic front pads" }).click();
    await page.getByRole("button", { name: "Restore offer" }).click();
    await expect(blockers).not.toContainText("archived");

    await page.goto("/shop/o1/offers?q=ceramic");
    await expect(page.getByTestId("shop-offer").filter({ visible: true })).toHaveCount(1);
    await page.goto("/shop/o1/offers?q=nothing-like-it");
    await expect(page.getByText("No offers here.")).toBeVisible();
  });

  test("an owner adds, promotes and removes staff, and cannot leave the shop without an owner", async ({ page }) => {
    await signIn(page, ownerPhone(), "/shop");
    await page.goto("/shop/o1/staff");
    const members = page.getByTestId("member");
    await expect(members).toHaveCount(1);
    await expect(members.first()).toContainText("You");

    // The only owner cannot become a manager.
    await members.first().getByLabel("Role").selectOption("manager");
    await expect(page.getByText("A shop must keep at least one owner.")).toBeVisible();

    await page.getByLabel(/^Mobile number/).fill("0100 123 4567");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Added.")).toBeVisible();
    await expect(members).toHaveCount(2);
    await page.getByLabel(/^Mobile number/).fill("01001234567");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("This person is already in the shop.")).toBeVisible();

    const added = members.filter({ hasText: "+201001234567" });
    await added.getByLabel("Role").selectOption("manager");
    await expect(page.getByText("Role changed.")).toBeVisible();
    await expect(added.getByLabel("Role")).toHaveValue("manager");
    await added.getByRole("button", { name: "Remove" }).click();
    await added.getByRole("button", { name: "Remove" }).click();
    await expect(members).toHaveCount(1);
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("the overview counts the shop's real offers, orders, team and imports", async ({ page }) => {
    await signIn(page, ownerPhone(), "/shop");
    await page.goto("/shop/o1");
    const figures = page.getByTestId("shop-figures");
    await expect(figures).toContainText("Active offers");
    await expect(figures).toContainText("0 visible to buyers");
    await expect(figures).toContainText("Orders waiting for you");
    await expect(page.getByText("Members: 1")).toBeVisible();
    await expect(page.getByText("No source added yet.")).toBeVisible();

    // One used offer with none in stock and no photo: buyers cannot see it.
    await page.goto("/shop/o1/offers/new");
    await page.getByLabel(/^Offer title/).fill("Used pads");
    await page.getByRole("searchbox", { name: "Find a part" }).fill("brake");
    await page.getByRole("button", { name: "Front brake pads" }).click();
    await page.getByLabel(/^Condition/).selectOption("used");
    await page.getByLabel(/^Price in EGP/).fill("300");
    await page.getByLabel(/^Quantity available/).fill("0");
    await page.getByRole("button", { name: "Add offer" }).click();
    await expect(page).toHaveURL(/\/shop\/o1\/offers\/[0-9a-f-]{36}$/);

    await page.goto("/shop/o1");
    const card = (label: string) => figures.locator("> *").filter({ hasText: label });
    await expect(figures).toContainText("Active offers");
    await expect(card("Offers buyers cannot see")).toContainText("1");
    await expect(card("Out of stock")).toContainText("1");
    await expect(page.getByText("Need a photo")).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("someone who is not in the shop gets not found on its pages", async ({ page }) => {
    await signIn(page, buyerPhone(), "/shop");
    for (const path of ["/shop/o1", "/shop/o1/offers", "/shop/o1/offers/new", "/shop/o1/offers/01934f4e-0000-7000-8000-000000008001", "/shop/o1/staff", "/shop/o1/imports"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
      await expect(page.getByTestId("shop-name")).toHaveCount(0);
    }
  });

  test("an unknown offer of the owner's own shop is not found", async ({ page }) => {
    await signIn(page, ownerPhone(), "/shop");
    await page.goto("/shop/o1/offers/01934f4e-0000-7000-8000-000000000999");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  test("Arabic: the dashboard reads right to left", async ({ page }) => {
    await signIn(page, ownerPhone(), "/shop");
    await gotoAr(page, "/shop/o1/offers/new");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "عرض جديد" })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    // Nothing is wider than a phone screen (the offers search form once was).
    for (const path of ["/shop/o1/offers/new", "/shop/o1/offers"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
    }
  });
});
