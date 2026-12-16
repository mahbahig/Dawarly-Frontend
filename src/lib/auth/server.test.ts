import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieJar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (cookieJar.has(name) ? { value: cookieJar.get(name) } : undefined) }),
}));
vi.mock("next/navigation", () => ({ useParams: () => ({ locale: "en" }),
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
// React's request cache only exists inside a server render; in tests each call runs.
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), cache: <T,>(fn: T) => fn }));

const { getCurrentUser, getMyOrganizations, requireUser } = await import("./server");

const user = { id: "u1", phone: "+201012345678", displayName: null, locale: "ar", createdAt: "2026-12-14T00:00:00.000Z" };

describe("server session helpers", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    cookieJar.clear();
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test");
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("is signed out without the access cookie, and does not call the API", async () => {
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards only the access cookie to the API", async () => {
    cookieJar.set("dawarly_at", "tok");
    cookieJar.set("other", "secret");
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ user }), { status: 200 }));
    await expect(getCurrentUser()).resolves.toEqual({ ...user, username: null });
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(new Headers(init.headers).get("Cookie")).toBe("dawarly_at=tok");
  });

  it("treats a rejected cookie as signed out and redirects private pages to sign-in", async () => {
    cookieJar.set("dawarly_at", "expired");
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ code: "UNAUTHENTICATED", message: "x", requestId: "r" }), { status: 401 }));
    await expect(requireUser("en", "/account")).rejects.toThrow("REDIRECT /login?next=%2Faccount");
  });

  it("does not hide API outages as sign-outs", async () => {
    cookieJar.set("dawarly_at", "tok");
    fetchMock.mockRejectedValue(new TypeError("down"));
    await expect(getCurrentUser()).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  });

  it("lists the user's shops", async () => {
    cookieJar.set("dawarly_at", "tok");
    const org = {
      id: "o1",
      type: "parts_shop",
      name: "El Nour",
      phone: "+2035551234",
      verificationStatus: "pending",
      createdAt: "2026-12-14T00:00:00.000Z",
      role: "owner",
      permissions: ["org.read"],
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ items: [org] }), { status: 200 }));
    await expect(getMyOrganizations()).resolves.toEqual([org]);
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.test/v1/me/organizations");
  });
});
