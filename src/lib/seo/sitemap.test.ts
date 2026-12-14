import { describe, expect, it, vi } from "vitest";
import { buildSitemap, MAX_PAGES } from "./sitemap";

const BASE = "https://dawarly.example";
const API = "https://api.example/";
const id = (n: number) => `01934f4e-0000-7000-8000-${String(n).padStart(12, "0")}`;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("buildSitemap", () => {
  it("lists the landing page and every listed part, following the API's pages", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ items: [{ partId: id(1), lastModified: "2026-12-01T00:00:00.000Z" }], nextCursor: id(1) }))
      .mockResolvedValueOnce(json({ items: [{ partId: id(2), lastModified: "2026-12-02T00:00:00.000Z" }], nextCursor: null }));
    const entries = await buildSitemap(BASE, API, fetchImpl);
    expect(entries.map((e) => e.url)).toEqual([`${BASE}/`, `${BASE}/parts/${id(1)}`, `${BASE}/parts/${id(2)}`]);
    expect(entries[2].lastModified).toBe("2026-12-02T00:00:00.000Z");
    expect(String(fetchImpl.mock.calls[0][0])).toBe("https://api.example/v1/catalog/sitemap?limit=5000");
    expect(String(fetchImpl.mock.calls[1][0])).toBe(`https://api.example/v1/catalog/sitemap?limit=5000&cursor=${id(1)}`);
  });

  it("stops at the 50,000-URL limit of one sitemap file", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async () => json({ items: [{ partId: id(1), lastModified: "2026-12-01T00:00:00.000Z" }], nextCursor: id(1) }));
    await buildSitemap(BASE, API, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledTimes(MAX_PAGES);
  });

  it.each([
    ["the API is down", () => Promise.reject(new Error("ECONNREFUSED"))],
    ["the API errors", () => Promise.resolve(json({ code: "INTERNAL_ERROR" }, 500))],
    ["the answer is not a sitemap page", () => Promise.resolve(json({ items: [{ partId: "../admin", lastModified: "x" }], nextCursor: null }))],
  ])("still lists the landing page when %s", async (_, answer) => {
    const entries = await buildSitemap(BASE, API, vi.fn<typeof fetch>().mockImplementation(answer));
    expect(entries.map((e) => e.url)).toEqual([`${BASE}/`]);
  });

  it("does not call anything when the API address is not set", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    expect((await buildSitemap(BASE, undefined, fetchImpl)).map((e) => e.url)).toEqual([`${BASE}/`]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
