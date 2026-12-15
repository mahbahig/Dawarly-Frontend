import { act, render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/i18n/messages/en";
import { SignInFlow } from "./SignInFlow";

/** These tests show the English UI (URLs never carry the language). */
const render = (ui: ReactElement) => rtlRender(<LocaleProvider locale="en">{ui}</LocaleProvider>);

const replace = vi.fn();
const refresh = vi.fn();
const router = { replace, refresh };
let search = new URLSearchParams();
vi.mock("next/navigation", () => ({ useParams: () => ({ locale: "en" }),
  useRouter: () => router,
  useSearchParams: () => search,
}));

const user = { id: "u1", phone: "+201012345678", displayName: null, locale: "en", createdAt: "2026-12-14T00:00:00.000Z" };
type Reply = { status: number; body?: unknown };
const err = (status: number, code: string): Reply => ({ status, body: { code, message: "x", requestId: "r" } });
const signedOut = err(401, "UNAUTHENTICATED");
const codeSent = (resendAfterSeconds = 60): Reply => ({ status: 202, body: { expiresInSeconds: 300, resendAfterSeconds } });

/** Answers API calls by path, in order. */
function api(routes: Record<string, Reply[]>) {
  const calls: { path: string; body: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const path = new URL(url).pathname.replace("/v1", "");
      calls.push({ path, body: init.body ? JSON.parse(String(init.body)) : undefined });
      const reply = routes[path]?.shift() ?? { status: 500, body: { code: "INTERNAL_ERROR", message: "x", requestId: "r" } };
      return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), { status: reply.status });
    }),
  );
  return calls;
}

function renderFlow() {
  render(<SignInFlow locale="en" text={en.auth} errors={en.errors} twoFactor={{ text: en.controlPlane.twoFactor, errors: en.errors }} />);
}

async function logIn(phone = "010 1234 5678", password = "my-secret-pass") {
  await userEvent.type(await screen.findByLabelText(/^Mobile number/), phone);
  if (password) await userEvent.type(screen.getByLabelText(/^Password/), password);
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

/** Opens "Create an account" or "Forgot your password?" and asks for a code. */
async function startSetup(link: string, phone = "010 1234 5678") {
  await userEvent.click(await screen.findByRole("button", { name: link }));
  await userEvent.type(screen.getByLabelText(/^Mobile number/), phone);
  await userEvent.click(screen.getByRole("button", { name: "Send code" }));
}

describe("SignInFlow", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test");
    search = new URLSearchParams();
    replace.mockReset();
    refresh.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns straight to the requested page when the session can be renewed", async () => {
    search = new URLSearchParams({ next: "/shop" });
    api({ "/auth/refresh": [{ status: 200, body: { user } }] });
    renderFlow();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/shop"), { timeout: 3000 });
  });

  it("ignores an outside next= and goes to the role dashboard", async () => {
    search = new URLSearchParams({ next: "https://evil.example" });
    api({ "/auth/refresh": [{ status: 200, body: { user } }] });
    renderFlow();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"), { timeout: 3000 });
  });

  it("signs in with phone and password, then goes to the requested page", async () => {
    search = new URLSearchParams({ next: "/shop" });
    const calls = api({ "/auth/refresh": [signedOut], "/auth/login": [{ status: 200, body: { user, isNewUser: false } }] });
    renderFlow();
    expect(await screen.findByLabelText(/^Mobile number/)).toHaveFocus();
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute("type", "password");
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute("autocomplete", "current-password");
    await logIn();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/shop"), { timeout: 3000 });
    expect(refresh).toHaveBeenCalled();
    expect(calls.map((c) => c.path)).toEqual(["/auth/refresh", "/auth/login"]);
    expect(calls[1].body).toEqual({ phone: "+201012345678", password: "my-secret-pass" });
  });

  it("checks the phone and password before asking the API", async () => {
    const calls = api({ "/auth/refresh": [signedOut] });
    renderFlow();
    await logIn("12345", "");
    expect(screen.getByLabelText(/^Mobile number/)).toHaveAccessibleDescription(/Example.*Enter a valid Egyptian mobile/);
    expect(screen.getByLabelText(/^Mobile number/)).toHaveFocus();
    expect(screen.getByLabelText(/^Password/)).toHaveAccessibleDescription(en.auth.passwordError);
    expect(calls).toHaveLength(1);
  });

  it.each([
    ["INVALID_CREDENTIALS", 401],
    ["LOGIN_LOCKED", 429],
    ["RATE_LIMITED", 429],
  ] as const)("explains %s without saying which field was wrong", async (code, status) => {
    api({ "/auth/refresh": [signedOut], "/auth/login": [err(status, code)] });
    renderFlow();
    await logIn();
    expect(await screen.findByRole("alert")).toHaveTextContent(en.errors[code]);
    expect(screen.getByLabelText(/^Password/)).not.toHaveAccessibleDescription(en.errors[code]);
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows and hides the password with an eye button named for screen readers", async () => {
    api({ "/auth/refresh": [signedOut] });
    renderFlow();
    const toggle = await screen.findByRole("button", { name: "Show password" });
    expect(toggle).not.toHaveTextContent(/\S/);
    expect(toggle.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(toggle);
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute("type", "text");
    await userEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute("type", "password");
  });

  it("creates an account: phone, then code and a new password, then signs in", async () => {
    const calls = api({
      "/auth/refresh": [signedOut],
      "/auth/otp/request": [codeSent()],
      "/auth/password/setup": [{ status: 200, body: { user, isNewUser: true } }],
    });
    renderFlow();
    await startSetup("Create an account");
    expect(screen.getByRole("heading", { name: en.auth.setup.signup.title })).toBeInTheDocument();
    const code = await screen.findByLabelText(/^Code/);
    expect(code).toHaveFocus();
    expect(screen.getByText("+201012345678")).toBeInTheDocument();
    expect(screen.getByText(/new code in 60 seconds/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^New password/)).toHaveAttribute("autocomplete", "new-password");

    await userEvent.type(code, "١٢٣٤٥٦");
    await userEvent.type(screen.getByLabelText(/^New password/), "brand-new-pass");
    await userEvent.click(screen.getByRole("button", { name: en.auth.setup.signup.submit }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"), { timeout: 3000 });
    expect(calls.map((c) => c.path)).toEqual(["/auth/refresh", "/auth/otp/request", "/auth/password/setup"]);
    expect(calls[1].body).toEqual({ phone: "+201012345678", locale: "en" });
    expect(calls[2].body).toEqual({ phone: "+201012345678", code: "123456", password: "brand-new-pass" });
  });

  it("resets a forgotten password the same way, with its own wording", async () => {
    api({ "/auth/refresh": [signedOut], "/auth/otp/request": [codeSent()], "/auth/password/setup": [{ status: 200, body: { user, isNewUser: false } }] });
    renderFlow();
    await startSetup("Forgot your password?");
    expect(await screen.findByRole("heading", { name: en.auth.setup.reset.title })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^Code/), "123456");
    await userEvent.type(screen.getByLabelText(/^New password/), "another-pass");
    await userEvent.click(screen.getByRole("button", { name: en.auth.setup.reset.submit }));
    await waitFor(() => expect(replace).toHaveBeenCalled());
  });

  it("checks the code and a short password before asking the API", async () => {
    const calls = api({ "/auth/refresh": [signedOut], "/auth/otp/request": [codeSent()] });
    renderFlow();
    await startSetup("Create an account");
    await userEvent.type(await screen.findByLabelText(/^Code/), "123456");
    await userEvent.type(screen.getByLabelText(/^New password/), "short");
    await userEvent.click(screen.getByRole("button", { name: en.auth.setup.signup.submit }));
    expect(screen.getByLabelText(/^New password/)).toHaveAccessibleDescription(/At least 8.*Use at least 8/);
    expect(screen.getByLabelText(/^New password/)).toHaveFocus();
    expect(calls.map((c) => c.path)).not.toContain("/auth/password/setup");
  });

  it("shows a wrong code next to the code field", async () => {
    api({ "/auth/refresh": [signedOut], "/auth/otp/request": [codeSent()], "/auth/password/setup": [err(400, "OTP_INVALID")] });
    renderFlow();
    await startSetup("Create an account");
    await userEvent.type(await screen.findByLabelText(/^Code/), "000000");
    await userEvent.type(screen.getByLabelText(/^New password/), "brand-new-pass");
    await userEvent.click(screen.getByRole("button", { name: en.auth.setup.signup.submit }));
    expect(await screen.findByText(en.errors.OTP_INVALID)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Code/)).toHaveAccessibleDescription(en.errors.OTP_INVALID);
    expect(replace).not.toHaveBeenCalled();
  });

  it("explains a rate limit when asking for a code", async () => {
    api({ "/auth/refresh": [signedOut], "/auth/otp/request": [err(429, "RATE_LIMITED")] });
    renderFlow();
    await startSetup("Create an account");
    expect(await screen.findByRole("alert")).toHaveTextContent(en.errors.RATE_LIMITED);
    expect(screen.getByLabelText(/^Mobile number/)).toBeInTheDocument();
  });

  it("offers a new code only after the wait, can change the number, and goes back to sign-in", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const calls = api({ "/auth/refresh": [signedOut], "/auth/otp/request": [codeSent(2), codeSent()] });
    renderFlow();
    await startSetup("Create an account");
    await screen.findByLabelText(/^Code/);
    expect(screen.queryByRole("button", { name: "Send a new code" })).not.toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
    await userEvent.click(await screen.findByRole("button", { name: "Send a new code" }));
    expect(await screen.findByText(en.auth.resent)).toBeInTheDocument();
    expect(calls.filter((c) => c.path === "/auth/otp/request")).toHaveLength(2);

    await userEvent.click(screen.getByRole("button", { name: "Change number" }));
    expect(screen.getByLabelText(/^Mobile number/)).toHaveValue("+201012345678");
    await userEvent.click(screen.getByRole("button", { name: en.auth.backToLogin }));
    expect(screen.getByLabelText(/^Password/)).toBeInTheDocument();
  });

  it("an admin gives the two-step code on this page: no session before it", async () => {
    const calls = api({
      "/auth/refresh": [signedOut],
      "/auth/login": [{ status: 200, body: { twoFactor: { setup: false } } }],
      "/auth/2fa/complete": [err(400, "TWO_FACTOR_INVALID"), { status: 200, body: { user, isNewUser: false } }],
    });
    renderFlow();
    await logIn();
    const code = await screen.findByLabelText(/^App code/);
    expect(replace).not.toHaveBeenCalled();
    await userEvent.type(code, "000000");
    await userEvent.click(screen.getByRole("button", { name: en.controlPlane.twoFactor.verify }));
    expect(await screen.findByText(en.errors.TWO_FACTOR_INVALID)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    await userEvent.clear(code);
    await userEvent.type(code, "١٢٣٤٥٦");
    await userEvent.click(screen.getByRole("button", { name: en.controlPlane.twoFactor.verify }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"), { timeout: 3000 });
    expect(calls.filter((c) => c.path === "/auth/2fa/complete").map((c) => c.body)).toEqual([{ code: "000000" }, { code: "123456" }]);
  });

  it("an expired second step goes back to the phone and password", async () => {
    api({
      "/auth/refresh": [signedOut],
      "/auth/login": [{ status: 200, body: { twoFactor: { setup: false } } }],
      "/auth/2fa/complete": [err(401, "SECOND_STEP_EXPIRED")],
    });
    renderFlow();
    await logIn();
    await userEvent.type(await screen.findByLabelText(/^App code/), "123456");
    await userEvent.click(screen.getByRole("button", { name: en.controlPlane.twoFactor.verify }));
    expect(await screen.findByText(en.errors.SECOND_STEP_EXPIRED)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Mobile number/)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

});
