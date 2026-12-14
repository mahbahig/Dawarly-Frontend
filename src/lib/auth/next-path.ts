/**
 * Where to go after signing in. Only paths on this site are accepted, so a
 * crafted `?next=` cannot send people to another website (open redirect) or
 * to a `javascript:` URL. English paths keep their /en prefix (proxy.ts).
 */
export function safeNextPath(raw: string | null | undefined): string {
  const fallback = "/account";
  if (!raw || raw.length > 512) return fallback;
  if (!raw.startsWith("/")) return fallback;
  if (raw.includes("//") || raw.includes("\\") || /[\u0000-\u001f]/.test(raw)) return fallback;
  const page = raw.replace(/^\/(ar|en)(?=\/|$|\?)/, "") || "/";
  if (page === "/login" || page.startsWith("/login?") || page.startsWith("/login/")) return fallback;
  return raw;
}

export function signInPath(next: string): string {
  return `/login?next=${encodeURIComponent(next)}`;
}
