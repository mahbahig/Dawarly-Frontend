import { expect, test, type Page } from "@playwright/test";
import { seriousViolations } from "./a11y";
import { setLanguage } from "./lang";
import { testPhone } from "./phones";

// Role homes against e2e/mock-api.mjs: phones ending in 1111 own a shop, in 9999 are admins.
const phone = (suffix: string) => testPhone(suffix);

async function signIn(page: Page, number: string, next = "/dashboard") {
  await setLanguage(page, "en");
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/^Mobile number/).fill(number);
  await page.getByLabel(/^Password/).fill("secret-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("signed-in home", () => {
  test("a signed-in buyer opening / gets their home, not the landing page", async ({ page }) => {
    await signIn(page, phone("2222"));
    await expect(page).toHaveURL(/\/home$/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hello");
    await expect(page.getByTestId("hero-cart")).toHaveText("0");
    await expect(page.getByText("You have not ordered anything yet.")).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("a visitor without a session gets the landing page at /", async ({ request }) => {
    const res = await request.get("/", { maxRedirects: 0 });
    expect(res.status()).toBe(200);
  });

  test("a shop owner's home is their shop dashboard", async ({ page }) => {
    await signIn(page, phone("1111"));
    await expect(page).toHaveURL(/\/shop\/o1$/);
  });

  test("the logo leads home", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "the sidebar logo is on desktop");
    await signIn(page, phone("2222"), "/cart");
    await page.locator("aside.app-sidebar").getByRole("link", { name: /Dawarly/ }).click();
    await expect(page).toHaveURL(/\/home$/);
  });
});

test.describe("Control Plane", () => {
  test("an admin sets up 2FA on the sign-in page, then sees the overview from the API", async ({ page }) => {
    await signIn(page, phone("9999"));
    // The second step is part of signing in: still on the sign-in page, not yet the Control Plane.
    await expect(page.getByRole("heading", { name: "Two-step verification" })).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    await page.getByRole("button", { name: "Start setup" }).click();
    await expect(page.getByRole("img", { name: "QR code to add Dawarly to your authenticator app" })).toBeVisible();
    await expect(page.getByTestId("totp-secret")).toContainText("JBSW Y3DP");
    await page.getByLabel(/^App code/).fill("12345");
    await page.getByRole("button", { name: "Turn on" }).click();
    await expect(page.getByText("Type 6 digits.")).toBeVisible();
    await page.getByLabel(/^App code/).fill("123456");
    await page.getByRole("button", { name: "Turn on" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    const figures = page.getByTestId("control-plane-figures");
    await expect(figures).toContainText("Shops awaiting verification");
    await expect(figures).toContainText("2");
    await expect(page.getByText("Balanced")).toBeVisible();
    await expect(page.getByText("admin.shop_verification_changed").filter({ visible: true })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("a wrong code is refused with the API's message", async ({ page }) => {
    await signIn(page, phone("9999"), "/admin");
    await page.getByRole("button", { name: "Start setup" }).click();
    await page.getByLabel(/^App code/).fill("000000");
    await page.getByRole("button", { name: "Turn on" }).click();
    await expect(page.getByText("That code is wrong. Type the current code from your authenticator app.")).toBeVisible();
  });

  test("a super admin manages administrators; a stale 2FA check asks for a code and retries", async ({ page }) => {
    await signIn(page, phone("8888"), "/admin/admins");
    await page.getByRole("button", { name: "Start setup" }).click();
    await page.getByLabel(/^App code/).fill("123456");
    await page.getByRole("button", { name: "Turn on" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Administrators" })).toBeVisible();
    // On phones the link is in the (closed) menu drawer: present either way.
    await expect(page.locator('a[href="/admin/admins"]').first()).toBeAttached();
    const rows = page.getByTestId("admin-row").filter({ visible: true });
    await expect(rows.filter({ hasText: "You" })).toContainText("Super admin");
    expect(await seriousViolations(page)).toEqual([]);

    // Add an admin: a fresh check passed moments ago, so it goes straight through.
    const added = phone("4444");
    const grant = page.getByRole("form", { name: "Add an admin" });
    await grant.getByLabel(/^Mobile number/).fill(added);
    await grant.getByRole("button", { name: "Add admin" }).click();
    const row = rows.filter({ hasText: `+2${added}` });
    await expect(row).toContainText("Not set up");
    await expect(row).toContainText("Admin");

    // Anyone can be invited, with or without an account; a disabled account is refused.
    await expect(page.getByText(/with or without a Dawarly account/)).toBeVisible();
    await grant.getByLabel(/^Mobile number/).fill("01012340000");
    await grant.getByRole("button", { name: "Add admin" }).click();
    await expect(page.getByText("The account with this number is disabled, so it cannot be made an admin.")).toBeVisible();

    // Without 2FA they cannot become a super admin: the API's reason is shown.
    await row.getByRole("button", { name: "Make super admin" }).click();
    await expect(page.getByText("This admin must set up two-step verification first.")).toBeVisible();

    // Later: the 2FA check is stale, so removing them asks for a code first.
    await page.request.post("http://localhost:4010/__test/admin/stale", { headers: { cookie: (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; ") } });
    await row.getByRole("button", { name: "Remove" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
    const fresh = page.getByRole("dialog", { name: "Confirm it is you" });
    await expect(fresh).toBeVisible();
    await fresh.getByLabel(/^App code/).fill("123456");
    await fresh.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText("Admin removed.")).toBeVisible();
    await expect(rows.filter({ hasText: `+2${added}` })).toHaveCount(0);
  });

  test("a plain admin does not see Administrators and gets not found there", async ({ page }) => {
    await signIn(page, phone("9999"), "/admin");
    await page.getByRole("button", { name: "Start setup" }).click();
    await page.getByLabel(/^App code/).fill("123456");
    await page.getByRole("button", { name: "Turn on" }).click();
    await expect(page.getByTestId("control-plane-figures")).toBeVisible();
    await expect(page.locator('a[href="/admin/admins"]')).toHaveCount(0);
    await page.goto("/admin/admins");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  test("admins start at the Control Plane but can still open their own home", async ({ page }) => {
    await signIn(page, phone("8888"));
    await page.getByRole("button", { name: "Start setup" }).click();
    await page.getByLabel(/^App code/).fill("123456");
    await page.getByRole("button", { name: "Turn on" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/home");
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByTestId("hero-cart")).toBeVisible();
  });

  test("someone who is not an admin gets not found and no Control Plane link", async ({ page }) => {
    await signIn(page, phone("2222"));
    await expect(page.getByRole("link", { name: "Control Plane" })).toHaveCount(0);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});
