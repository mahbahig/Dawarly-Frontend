import type { ZodType } from "zod";
import { ApiError, ApiErrorBodySchema, CLIENT_ERROR_CODES } from "./errors";

export interface ApiRequest<T> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Path under /v1, e.g. "/health". */
  path: string;
  /** Every response is parsed with its schema (architecture: Invariant 4). */
  schema: ZodType<T>;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  idempotencyKey?: string;
  signal?: AbortSignal;
  /** Cookies to forward when calling from a Server Component. */
  cookieHeader?: string;
}

export function apiBaseUrl(): string {
  // On the server, call the API directly when it is forwarded for browsers (next.config.ts).
  const url = (typeof window === "undefined" && process.env.API_ORIGIN) || process.env.NEXT_PUBLIC_API_URL;
  if (!url) throw new Error("NEXT_PUBLIC_API_URL is not set.");
  return url.replace(/\/+$/, "");
}

export function buildUrl(base: string, path: string, query?: ApiRequest<unknown>["query"]): string {
  if (!path.startsWith("/") || path.includes("..") || path.includes("//")) {
    throw new Error(`Invalid API path: ${path}`);
  }
  const url = new URL(`${base}/v1${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/**
 * The single way to call the Dawarly API. Auth travels in httpOnly cookies set
 * by the API (`credentials: "include"`); no token is ever read or stored here.
 * Responses that do not match their schema throw INVALID_RESPONSE.
 */
export async function apiRequest<T>(request: ApiRequest<T>, fetchImpl: typeof fetch = fetch): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  // FormData (file uploads) sets its own multipart Content-Type with the boundary.
  const isForm = typeof FormData !== "undefined" && request.body instanceof FormData;
  if (request.body !== undefined && !isForm) headers.set("Content-Type", "application/json");
  if (request.idempotencyKey) headers.set("Idempotency-Key", request.idempotencyKey);
  if (request.cookieHeader) headers.set("Cookie", request.cookieHeader);

  const url = buildUrl(apiBaseUrl(), request.path, request.query);

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: request.method ?? "GET",
      headers,
      body: request.body === undefined ? undefined : isForm ? (request.body as FormData) : JSON.stringify(request.body),
      credentials: "include",
      cache: "no-store",
      signal: request.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, CLIENT_ERROR_CODES.network, null);
  }

  const requestId = response.headers.get("X-Request-Id");
  const payload: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);

  if (!response.ok) {
    const parsed = ApiErrorBodySchema.safeParse(payload);
    if (parsed.success) {
      throw new ApiError(response.status, parsed.data.code, parsed.data.requestId, parsed.data.details);
    }
    throw new ApiError(response.status, CLIENT_ERROR_CODES.invalidResponse, requestId);
  }

  const parsed = request.schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(response.status, CLIENT_ERROR_CODES.invalidResponse, requestId);
  }
  return parsed.data;
}
