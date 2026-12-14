import type { Locale } from "@/lib/i18n/config";

/**
 * Where to go after signing in. Only paths inside this site's locale are
 * accepted, so a crafted `?next=` cannot send people to another website
 * (open redirect) or to a `javascript:` URL.
 */
export function safeNextPath(raw: string | null | undefined, locale: Locale): string {
  const fallback = `/${locale}/account`;
  if (!raw || raw.length > 512) return fallback;
  if (!raw.startsWith(`/${locale}/`) && raw !== `/${locale}`) return fallback;
  if (raw.includes("//") || raw.includes("\\") || /[\u0000-\u001f]/.test(raw)) return fallback;
  if (raw.startsWith(`/${locale}/sign-in`)) return fallback;
  return raw;
}

export function signInPath(locale: Locale, next: string): string {
  return `/${locale}/sign-in?next=${encodeURIComponent(next)}`;
}
