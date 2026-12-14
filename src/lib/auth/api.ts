import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Locale } from "@/lib/i18n/config";
import {
  OtpRequestResponseSchema,
  SignInResponseSchema,
  UserResponseSchema,
  type OtpRequestResponse,
  type User,
} from "./schemas";

/**
 * Browser-side auth calls. The API sets and clears the session cookies
 * (httpOnly); nothing here reads or stores a token.
 */
const NoContent = z.undefined();

export function requestOtp(phone: string, locale: Locale): Promise<OtpRequestResponse> {
  return apiRequest({ method: "POST", path: "/auth/otp/request", body: { phone, locale }, schema: OtpRequestResponseSchema });
}

/** Phone and password. The API answers INVALID_CREDENTIALS for any wrong pair. */
export async function loginWithPassword(phone: string, password: string): Promise<User> {
  const result = await apiRequest({ method: "POST", path: "/auth/login", body: { phone, password }, schema: SignInResponseSchema });
  return result.user;
}

/** Sign-up and "forgot password": a code from requestOtp proves the phone, then the password is set and a session starts. */
export async function setPasswordWithCode(phone: string, code: string, password: string): Promise<{ user: User; isNewUser: boolean }> {
  return apiRequest({ method: "POST", path: "/auth/password/setup", body: { phone, code, password }, schema: SignInResponseSchema });
}

/** Rotates the session with the refresh cookie. Resolves to null when there is no valid session. */
export async function refreshSession(): Promise<User | null> {
  try {
    return (await apiRequest({ method: "POST", path: "/auth/refresh", schema: UserResponseSchema })).user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function signOut(): Promise<void> {
  await apiRequest({ method: "POST", path: "/auth/logout", schema: NoContent });
}

export async function signOutEverywhere(): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: "/auth/logout-all", schema: NoContent }));
}

/**
 * Runs a call that needs a session. If the access cookie has expired (401),
 * refreshes once and retries once; a second 401 is passed on to the caller.
 */
export async function withSessionRefresh<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    // Only an expired or missing session is worth a refresh; other 401s (e.g. wrong credentials) are answers.
    if (!(error instanceof ApiError) || error.status !== 401 || error.code !== "UNAUTHENTICATED") throw error;
    const user = await refreshSession();
    if (!user) throw error;
    return call();
  }
}
