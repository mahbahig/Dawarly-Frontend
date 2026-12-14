import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/i18n/messages/en";
import { SignInFlow } from "./SignInFlow";

const replace = vi.fn();
const refresh = vi.fn();
const router = { replace, refresh };
let search = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => search,
}));

const user = { id: "u1", phone: "+201012345678", displayName: null, locale: "en", createdAt: "2026-12-14T00:00:00.000Z" };
type Reply = { status: number; body?: unknown };
const err = (status: number, code: string): Reply => ({ status, body: { code, message: "x", requestId: "r" } });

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
  render(<SignInFlow locale="en" text={en.auth} errors={en.errors} />);
}

async function enterPhone(value = "010 1234 5678") {
  const phone = await screen.findByLabelText(/^Mobile number/);
  await userEvent.type(phone, value);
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
    search = new URLSearchParams({ next: "/en/shop" });
    api({ "/auth/refresh": [{ status: 200, body: { user } }] });
    renderFlow();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/en/shop"));
  });

  it("signs in with phone and code, then goes to the requested page", async () => {
    search = new URLSearchParams({ next: "/en/shop" });
    const calls = api({
      "/auth/refresh": [err(401, "UNAUTHENTICATED")],
      "/auth/otp/request": [{ status: 202, body: { expiresInSeconds: 300, resendAfterSeconds: 60 } }],
      "/auth/otp/verify": [{ status: 200, body: { user, isNewUser: false } }],
    });
    renderFlow();
    await enterPhone();

    const code = await screen.findByLabelText(/^Code/);
    expect(code).toHaveFocus();
    expect(code).toHaveValue("");
    expect(screen.getByText("+201012345678")).toBeInTheDocument();
    expect(screen.getByText(/new code in 60 seconds/)).toBeInTheDocument();

    await userEvent.type(code, "١٢٣٤٥٦");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/en/shop"));
    expect(refresh).toHaveBeenCalled();
    expect(calls.map((c) => c.path)).toEqual(["/auth/refresh", "/auth/otp/request", "/auth/otp/verify"]);
    expect(calls[1].body).toEqual({ phone: "+201012345678", locale: "en" });
    expect(calls[2].body).toEqual({ phone: "+201012345678", code: "123456" });
  });

  it("ignores an outside next= and goes to the account page", async () => {
    search = new URLSearchParams({ next: "https://evil.example" });
    api({ "/auth/refresh": [{ status: 200, body: { user } }] });
    renderFlow();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/en/account"));
  });

  it("checks the phone before asking the API", async () => {
    const calls = api({ "/auth/refresh": [err(401, "UNAUTHENTICATED")] });
    renderFlow();
    await enterPhone("12345");
    expect(screen.getByLabelText(/^Mobile number/)).toHaveAccessibleDescription(/Example.*Enter a valid Egyptian mobile/);
    expect(screen.getByLabelText(/^Mobile number/)).toHaveFocus();
    expect(calls).toHaveLength(1);
  });

  it("shows a wrong code next to the field and keeps the user on the code step", async () => {
    api({
      "/auth/refresh": [err(401, "UNAUTHENTICATED")],
      "/auth/otp/request": [{ status: 202, body: { expiresInSeconds: 300, resendAfterSeconds: 60 } }],
      "/auth/otp/verify": [err(400, "OTP_INVALID")],
    });
    renderFlow();
    await enterPhone();
    await userEvent.type(await screen.findByLabelText(/^Code/), "000000");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText(en.errors.OTP_INVALID)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Code/)).toHaveAccessibleDescription(en.errors.OTP_INVALID);
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    ["OTP_LOCKED", 429],
    ["OTP_EXPIRED", 400],
  ] as const)("explains %s", async (code, status) => {
    api({
      "/auth/refresh": [err(401, "UNAUTHENTICATED")],
      "/auth/otp/request": [{ status: 202, body: { expiresInSeconds: 300, resendAfterSeconds: 60 } }],
      "/auth/otp/verify": [err(status, code)],
    });
    renderFlow();
    await enterPhone();
    await userEvent.type(await screen.findByLabelText(/^Code/), "123456");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(en.errors[code]);
  });

  it("explains a rate limit when asking for a code", async () => {
    api({ "/auth/refresh": [err(401, "UNAUTHENTICATED")], "/auth/otp/request": [err(429, "RATE_LIMITED")] });
    renderFlow();
    await enterPhone();
    expect(await screen.findByRole("alert")).toHaveTextContent(en.errors.RATE_LIMITED);
    expect(screen.getByLabelText(/^Mobile number/)).toBeInTheDocument();
  });

  it("offers a new code only after the wait, and can go back to change the number", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const calls = api({
      "/auth/refresh": [err(401, "UNAUTHENTICATED")],
      "/auth/otp/request": [
        { status: 202, body: { expiresInSeconds: 300, resendAfterSeconds: 2 } },
        { status: 202, body: { expiresInSeconds: 300, resendAfterSeconds: 60 } },
      ],
    });
    renderFlow();
    await enterPhone();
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
  });
});
