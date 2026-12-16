import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { setLanguage } from "./lang";
import { testPhone } from "./phones";

// The app shell: sidebar, mobile drawer, top bar (theme, notifications, account menu).
const ownerPhone = () => testPhone("1111");
const buyerPhone = () => testPhone("2222", "011");

async function signIn(page: Page, phone: string, next = "/garage") {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(phone);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

test.describe("app shell", () => {
  test("desktop: the sidebar collapses to icons with tooltips, and stays collapsed after a reload", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "the sidebar is a drawer on phones");
    await signIn(page, buyerPhone());
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    await expect(nav.getByRole("link", { name: "My garage" })).toHaveAttribute("aria-current", "page");

    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-sidebar", "collapsed");
    await nav.getByRole("link", { name: "Cart" }).hover();
    await expect(page.getByRole("tooltip")).toHaveText("Cart");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-sidebar", "collapsed");
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-sidebar", "collapsed");
    await page.reload();
    await expect(page.locator("html")).not.toHaveAttribute("data-sidebar", "collapsed");
  });

  test("phones: the menu opens a drawer that closes after choosing a page", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "desktop has the sidebar");
    await signIn(page, buyerPhone());
    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Menu" });
    await expect(drawer).toBeVisible();
    await drawer.getByRole("link", { name: "Cart" }).click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(drawer).toBeHidden();
    // Nothing is wider than the screen.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test("only shop members see the shop section, with their shop's pages", async ({ page }, info) => {
    await signIn(page, ownerPhone(), "/shop");
    if (info.project.name === "phone") await page.getByRole("button", { name: "Open menu" }).click();
    const nav = page.getByRole("navigation", { name: "Main navigation" }).last();
    await expect(nav.getByRole("link", { name: "Stock import" })).toHaveAttribute("href", "/shop/o1/imports");
    await expect(nav.getByRole("link", { name: "Staff" })).toBeVisible();

    const buyer = await page.context().browser()!.newContext();
    const other = await buyer.newPage();
    await signIn(other, buyerPhone());
    if (info.project.name === "phone") await other.getByRole("button", { name: "Open menu" }).click();
    await expect(other.getByRole("link", { name: "Stock import" })).toHaveCount(0);
    await buyer.close();
  });

  test("appearance: dark and light are saved; system follows the device (in the account menu, as nShare)", async ({ page }) => {
    await signIn(page, buyerPhone());
    await page.getByTestId("user-menu").click();
    // Checked with the menu open: inside role="menu" only menu items may sit.
    const appearance = page.getByRole("menu").getByRole("group", { name: "Appearance" });
    await expect(appearance.getByRole("menuitemradio", { name: "System" })).toHaveAttribute("aria-checked", "true");
    expect(await seriousViolations(page)).toEqual([]);
    await appearance.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await seriousViolations(page)).toEqual([]);

    await page.emulateMedia({ colorScheme: "light" });
    await page.getByTestId("user-menu").click();
    await page.getByRole("menu").getByRole("menuitemradio", { name: "System" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("the account menu works from the keyboard", async ({ page }) => {
    await signIn(page, buyerPhone());
    const trigger = page.getByTestId("user-menu");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu", { name: "Account menu" });
    await expect(menu).toBeVisible();
    // The appearance switch comes first, then the links: the arrows walk through all of them.
    await expect(menu.getByRole("menuitemradio", { name: "Light" })).toBeFocused();
    for (const name of ["Dark", "System"]) {
      await page.keyboard.press("ArrowDown");
      await expect(menu.getByRole("menuitemradio", { name })).toBeFocused();
    }
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitem", { name: "Profile" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitem", { name: "Security & sessions" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("the bell shows the API's notifications", async ({ page }) => {
    await signIn(page, buyerPhone());
    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(page.getByRole("menu", { name: "Notifications" })).toContainText("No notifications yet.");
  });

  test("Arabic: the shell reads right to left", async ({ page }, info) => {
    await signIn(page, buyerPhone());
    await setLanguage(page, "ar");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    if (info.project.name === "desktop") {
      // The sidebar sits on the right in Arabic.
      const sidebar = page.locator("aside.app-sidebar");
      await expect(sidebar).toBeVisible();
      const box = await sidebar.boundingBox();
      const width = page.viewportSize()!.width;
      expect(box!.x + box!.width).toBeGreaterThan(width - 5);
    }
    expect(await seriousViolations(page)).toEqual([]);
  });
});
