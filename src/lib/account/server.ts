import "server-only";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader } from "@/lib/auth/server";
import { SessionListSchema, type Session } from "./schemas";

/** The caller's working sessions, per request. Call after requireUser. */
export async function getSessions(): Promise<Session[]> {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) throw new ApiError(401, "UNAUTHENTICATED", null);
  return (await apiRequest({ path: "/me/sessions", schema: SessionListSchema, cookieHeader })).items;
}
