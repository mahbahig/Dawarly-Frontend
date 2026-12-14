import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";

// Admin 2FA (B15). A new secret until 2FA is enabled; then a code per session.

export async function startTwoFactorSetup(): Promise<{ secret: string; otpauthUri: string }> {
  return withSessionRefresh(() => apiRequest({ method: "POST", path: "/admin/2fa/setup", schema: z.object({ secret: z.string(), otpauthUri: z.string() }) }));
}

export async function enableTwoFactor(code: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: "/admin/2fa/enable", body: { code }, schema: z.unknown() }));
}

export async function verifyTwoFactor(code: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: "/admin/2fa/verify", body: { code }, schema: z.unknown() }));
}

// Admin roles (platform Phase 2, super admins). Each change needs 2FA within
// five minutes: the API answers 403 ADMIN_2FA_FRESH_REQUIRED, then verify again.

const AdminSchema = z.object({ admin: z.object({ userId: z.string(), role: z.enum(["admin", "super_admin"]) }).loose() });

export async function grantAdmin(phone: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "POST", path: "/admin/admins", body: { phone }, schema: AdminSchema }));
}

export async function changeAdminRole(userId: string, role: "admin" | "super_admin"): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "PATCH", path: `/admin/admins/${encodeURIComponent(userId)}`, body: { role }, schema: AdminSchema }));
}

export async function revokeAdmin(userId: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "DELETE", path: `/admin/admins/${encodeURIComponent(userId)}`, schema: z.unknown() }));
}
