import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Locale } from "@/lib/i18n/config";
import {
  OtpRequestResponseSchema,
  SignInAnswerSchema,
  SignInResponseSchema,
  UserResponseSchema,
  type OtpRequestResponse,
  type SignInAnswer,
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

/** Phone and password. The API answers INVALID_CREDENTIALS for any wrong pair; admins get the second step instead of a session. */
export function loginWithPassword(phone: string, password: string): Promise<SignInAnswer> {
  return apiRequest({ method: "POST", path: "/auth/login", body: { phone, password }, schema: SignInAnswerSchema });
}

/** Sign-up and "forgot password": a code from requestOtp proves the phone, then the password is set and a session starts. */
export async function setPasswordWithCode(phone: string, code: string, password: string): Promise<SignInAnswer> {
  return apiRequest({ method: "POST", path: "/auth/password/setup", body: { phone, code, password }, schema: SignInAnswerSchema });
}

/**
 * One-time access links (test deployments without SMS). The token comes from
 * the URL fragment, so it never reaches a server log; the API checks it.
 */
export function checkAccessLink(token: string): Promise<{ phoneMasked: string; isNewUser: boolean }> {
  return apiRequest({ method: "POST", path: "/auth/access-link/check", body: { token }, schema: z.object({ phoneMasked: z.string(), isNewUser: z.boolean() }) });
}

/** Uses the link (once): sets the password; members are signed in, admins get the second step. */
export function redeemAccessLink(token: string, password: string): Promise<SignInAnswer> {
  return apiRequest({ method: "POST", path: "/auth/access-link", body: { token, password }, schema: SignInAnswerSchema });
}

export const DEMO_ACCOUNTS = ["buyer", "mechanic", "shop_owner", "shop_staff"] as const;
export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

/**
 * One-click demo accounts (test deployments, DEMO_ACCOUNTS_ENABLED). Which
 * ones the API offers; when they are off the route is absent (404).
 */
export async function listDemoAccounts(): Promise<DemoAccount[]> {
  const { accounts } = await apiRequest({ path: "/auth/demo", schema: z.object({ accounts: z.array(z.object({ account: z.string() })) }) });
  // Only the ones this site has words for (a newer API may offer more).
  return DEMO_ACCOUNTS.filter((known) => accounts.some((a) => a.account === known));
}

/** Signs in as a demo account (none is an admin, so there is never a second step). */
export function signInAsDemo(account: DemoAccount): Promise<SignInAnswer> {
  return apiRequest({ method: "POST", path: "/auth/demo", body: { account }, schema: SignInAnswerSchema });
}

/** An admin's second step at sign-in (no session yet): the secret for the authenticator app, first time only. */
export function startSignInTwoFactorSetup(): Promise<{ secret: string; otpauthUri: string }> {
  return apiRequest({ method: "POST", path: "/auth/2fa/setup", schema: z.object({ secret: z.string(), otpauthUri: z.string() }) });
}

/** The authenticator code: the session starts now (cookies set by the API). */
export async function completeSignInTwoFactor(code: string): Promise<void> {
  await apiRequest({ method: "POST", path: "/auth/2fa/complete", body: { code }, schema: SignInResponseSchema });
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
