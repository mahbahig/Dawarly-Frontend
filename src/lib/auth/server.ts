import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { localePath, type Locale } from "@/lib/i18n/config";
import { signInPath } from "./next-path";
import { MyOrganizationsResponseSchema, UserResponseSchema, type MyOrganization, type User } from "./schemas";

/** The API's access cookie (Backend architecture: Auth and sessions). */
export const ACCESS_COOKIE = "dawarly_at";

/** The `Cookie` header to forward to the API: the access cookie only. */
export async function accessCookieHeader(): Promise<string | null> {
  const store = await cookies();
  const access = store.get(ACCESS_COOKIE)?.value;
  return access ? `${ACCESS_COOKIE}=${access}` : null;
}

/**
 * Data access layer for the session (node_modules/next/dist/docs/app/guides/
 * authentication-with-cache-components.md). Asks the API who the cookie
 * belongs to, once per request. Null when signed out or expired. Only the
 * access cookie is forwarded; the API decides everything.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const header = await accessCookieHeader();
  if (!header) return null;
  try {
    return (await apiRequest({ path: "/auth/me", schema: UserResponseSchema, cookieHeader: header })).user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

/**
 * For private pages. Sends signed-out visitors to sign-in, which renews an
 * expired access cookie with the refresh cookie and comes straight back.
 */
export async function requireUser(locale: Locale, currentPath: string): Promise<User> {
  const user = await getCurrentUser();
  // Sign-in and the way back stay in the page's language (/en/… for English).
  if (!user) redirect(localePath(locale, signInPath(localePath(locale, currentPath))));
  return user;
}

/** The shops the signed-in user belongs to. Call after `requireUser`. */
export const getMyOrganizations = cache(async (): Promise<MyOrganization[]> => {
  const header = await accessCookieHeader();
  if (!header) return [];
  try {
    return (await apiRequest({ path: "/me/organizations", schema: MyOrganizationsResponseSchema, cookieHeader: header }))
      .items;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return [];
    throw error;
  }
});
