import "server-only";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getAdminStatus, type AdminStatus } from "@/lib/admin/server";
import { requireUser } from "@/lib/auth/server";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { TwoFactorGate } from "./TwoFactorGate";

/**
 * Every Control Plane page starts here: signed out goes to sign-in, not an
 * admin is "not found", and without 2FA in this session the gate shows
 * instead of the page (`gate`). The API enforces all of it again.
 */
export async function adminGate(locale: Locale, t: Messages, path: string): Promise<{ status: AdminStatus; gate: ReactNode | null; me: string }> {
  const user = await requireUser(locale, path);
  const status = await getAdminStatus();
  if (!status) notFound();
  const gate = !status.twoFactorEnabled || !status.sessionVerified ? <TwoFactorGate text={t.controlPlane.twoFactor} errors={t.errors} enabled={status.twoFactorEnabled} /> : null;
  return { status, gate, me: user.id };
}
