/**
 * Theme and sidebar preferences. Kept in plain cookies (not sensitive; the
 * project never uses localStorage) and applied before the first paint by
 * public/theme.js, so static pages need no server-side reading.
 */
export const THEMES = ["light", "dark", "system"] as const;
export type ThemeChoice = (typeof THEMES)[number];
export const THEME_COOKIE = "dawarly_theme";
export const SIDEBAR_COOKIE = "dawarly_sidebar";
const ONE_YEAR = 60 * 60 * 24 * 365;

function readCookie(name: string): string | null {
  const match = new RegExp(`(?:^|; )${name}=([^;]*)`).exec(document.cookie);
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string): void {
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure}`;
}

export function savedTheme(): ThemeChoice {
  const value = readCookie(THEME_COOKIE);
  return THEMES.find((t) => t === value) ?? "system";
}

export function systemPrefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Saves the choice and applies it now. */
export function applyTheme(choice: ThemeChoice): void {
  writeCookie(THEME_COOKIE, choice);
  const dark = choice === "dark" || (choice === "system" && systemPrefersDark());
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

export function sidebarCollapsed(): boolean {
  return document.documentElement.getAttribute("data-sidebar") === "collapsed";
}

export function setSidebarCollapsed(collapsed: boolean): void {
  writeCookie(SIDEBAR_COOKIE, collapsed ? "collapsed" : "expanded");
  if (collapsed) document.documentElement.setAttribute("data-sidebar", "collapsed");
  else document.documentElement.removeAttribute("data-sidebar");
}
