import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { loginWithPassword, refreshSession, setPasswordWithCode, signOutEverywhere, withSessionRefresh } from "./api";

const user = { id: "u1", phone: "+201012345678", displayName: null, locale: "ar", createdAt: "2026-12-14T00:00:00.000Z" };

function json(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), { status });
}
const unauthenticated = () => json(401, { code: "UNAUTHENTICATED", message: "x", requestId: "r" });

describe("auth api", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test"));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("loginWithPassword sends credentials so the API can set its cookies", async () => {
    const fetchMock = vi.fn(async () => json(200, { user, isNewUser: false }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(loginWithPassword("+201012345678", "secret-pass")).resolves.toEqual({ user: { ...user, username: null }, isNewUser: false });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.test/v1/auth/login");
    expect(init.credentials).toBe("include");
    expect(JSON.parse(String(init.body))).toEqual({ phone: "+201012345678", password: "secret-pass" });
  });

  it("loginWithPassword passes on the second-step answer of an admin (no session yet)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(200, { twoFactor: { setup: false } })));
    await expect(loginWithPassword("+201012345678", "secret-pass")).resolves.toEqual({ twoFactor: { setup: false } });
  });

  it("setPasswordWithCode sends the phone, code and new password", async () => {
    const fetchMock = vi.fn(async () => json(200, { user, isNewUser: true }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(setPasswordWithCode("+201012345678", "123456", "new-secret")).resolves.toEqual({ user: { ...user, username: null }, isNewUser: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.test/v1/auth/password/setup");
    expect(JSON.parse(String(init.body))).toEqual({ phone: "+201012345678", code: "123456", password: "new-secret" });
  });

  it("refreshSession is null when there is no session, and throws on other errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => unauthenticated()));
    await expect(refreshSession()).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => json(503, { code: "SERVICE_UNAVAILABLE", message: "x", requestId: "r" })));
    await expect(refreshSession()).rejects.toBeInstanceOf(ApiError);
  });

  it("withSessionRefresh refreshes once on 401 and retries once", async () => {
    const responses = [unauthenticated(), json(200, { user }), json(204)];
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () => responses.shift()!);
    vi.stubGlobal("fetch", fetchMock);
    await signOutEverywhere();
    expect(fetchMock.mock.calls.map((c) => String(c[0]))).toEqual([
      "https://api.test/v1/auth/logout-all",
      "https://api.test/v1/auth/refresh",
      "https://api.test/v1/auth/logout-all",
    ]);
  });

  it("withSessionRefresh gives up when the refresh fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => unauthenticated()));
    const call = vi.fn(async () => Promise.reject(new ApiError(401, "UNAUTHENTICATED", null)));
    await expect(withSessionRefresh(call)).rejects.toMatchObject({ status: 401 });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("withSessionRefresh does not refresh on other errors", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(withSessionRefresh(async () => Promise.reject(new ApiError(403, "FORBIDDEN", null)))).rejects.toMatchObject({
      status: 403,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("withSessionRefresh does not refresh on a 401 that is an answer (wrong credentials), so nothing is retried", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const call = vi.fn(async () => Promise.reject(new ApiError(401, "INVALID_CREDENTIALS", null)));
    await expect(withSessionRefresh(call)).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    expect(call).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
