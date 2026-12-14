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
