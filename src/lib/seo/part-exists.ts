/**
 * Whether a catalog part exists, for a real 404 status on unknown part pages
 * (proxy.ts). Asks the API (public, cached there) with a short timeout and
 * remembers answers briefly in this process. Returns null when it cannot tell
 * (API slow or down): the page then renders as usual, so a temporary failure
 * never turns into a 404.
 */
const FOUND_TTL_MS = 10 * 60 * 1000;
const MISSING_TTL_MS = 60 * 1000;
const MAX_ENTRIES = 5000;
const TIMEOUT_MS = 1500;
const known = new Map<string, { exists: boolean; at: number }>();

export async function partExists(partId: string, fetchImpl: typeof fetch = fetch): Promise<boolean | null> {
  const now = Date.now();
  const hit = known.get(partId);
  if (hit && now - hit.at < (hit.exists ? FOUND_TTL_MS : MISSING_TTL_MS)) return hit.exists;

  const base = (process.env.API_ORIGIN || process.env.NEXT_PUBLIC_API_URL)?.replace(/\/+$/, "");
  if (!base) return null;
  try {
    const response = await fetchImpl(`${base}/v1/catalog/parts/${encodeURIComponent(partId)}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (response.status !== 200 && response.status !== 404) return null;
    const exists = response.status === 200;
    if (known.size >= MAX_ENTRIES) known.delete(known.keys().next().value as string);
    known.set(partId, { exists, at: now });
    return exists;
  } catch {
    return null;
  }
}

/** For tests. */
export function forgetParts(): void {
  known.clear();
}
