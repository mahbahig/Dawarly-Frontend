import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { UserResponseSchema, type User } from "@/lib/auth/schemas";

// Browser calls for the signed-in user's own account. The API acts on the caller only.

export async function updateProfile(changes: { displayName?: string | null; locale?: "ar" | "en" }): Promise<User> {
  return (await withSessionRefresh(() => apiRequest({ method: "PATCH", path: "/me/profile", body: changes, schema: UserResponseSchema }))).user;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: "/me/password", body: { currentPassword, newPassword }, schema: z.undefined() }));
}

/** Ends one session server-side (its tokens stop working at once). */
export async function revokeSession(sessionId: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "DELETE", path: `/me/sessions/${encodeURIComponent(sessionId)}`, schema: z.undefined() }));
}

export async function revokeOtherSessions(): Promise<number> {
  return (await withSessionRefresh(() => apiRequest({ method: "POST", path: "/me/sessions/revoke-others", schema: z.object({ revoked: z.number().int() }) }))).revoked;
}
