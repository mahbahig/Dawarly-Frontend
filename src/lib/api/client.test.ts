import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { apiRequest, buildUrl } from "./client";
import { ApiError } from "./errors";

const Schema = z.object({ status: z.literal("ok") });

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

describe("buildUrl", () => {
  it("adds the /v1 prefix and query parameters", () => {
    expect(buildUrl("https://api.dawarly.test", "/parts", { q: "فلتر", limit: 20, skip: undefined })).toBe(
      "https://api.dawarly.test/v1/parts?q=%D9%81%D9%84%D8%AA%D8%B1&limit=20",
    );
  });

  it.each(["parts", "/../admin", "//evil.example/x"])("rejects the unsafe path %j", (path) => {
    expect(() => buildUrl("https://api.dawarly.test", path)).toThrow("Invalid API path");
  });
});

describe("apiRequest", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.dawarly.test/");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends cookies, never caches, and parses the response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { status: "ok" }));
    await expect(apiRequest({ path: "/health", schema: Schema }, fetchMock)).resolves.toEqual({ status: "ok" });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.dawarly.test/v1/health");
    expect(init.credentials).toBe("include");
    expect(init.cache).toBe("no-store");
  });

  it("sends JSON bodies and the idempotency key", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(201, { status: "ok" }));
    await apiRequest(
      { method: "POST", path: "/orders", schema: Schema, body: { a: 1 }, idempotencyKey: "key-1" },
      fetchMock,
    );
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = new Headers(init.headers);
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Idempotency-Key")).toBe("key-1");
    expect(init.body).toBe('{"a":1}');
  });

  it("turns the API error body into an ApiError with field issues", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(400, {
        code: "VALIDATION_FAILED",
        message: "The request is not valid.",
        requestId: "req-1",
        details: [{ path: "phone", issue: "invalid_format" }],
      }),
    );
    const error = await apiRequest({ path: "/leads", schema: Schema }, fetchMock).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: "VALIDATION_FAILED", requestId: "req-1" });
    expect((error as ApiError).fieldIssues()).toEqual({ phone: "invalid_format" });
  });

  it("rejects a success response that does not match the schema", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(200, { status: "weird" }, { "X-Request-Id": "req-2" }),
    );
    await expect(apiRequest({ path: "/health", schema: Schema }, fetchMock)).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
      requestId: "req-2",
    });
  });

  it("rejects an error response that is not the standard shape", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502 }));
    await expect(apiRequest({ path: "/health", schema: Schema }, fetchMock)).rejects.toMatchObject({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  });

  it("reports network failures as NETWORK_ERROR", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    await expect(apiRequest({ path: "/health", schema: Schema }, fetchMock)).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });

  it("fails clearly when the API URL is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    await expect(apiRequest({ path: "/health", schema: Schema }, vi.fn())).rejects.toThrow(
      "NEXT_PUBLIC_API_URL is not set",
    );
  });
});
