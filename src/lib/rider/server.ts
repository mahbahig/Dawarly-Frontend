import "server-only";
import { cache } from "react";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader } from "@/lib/auth/server";
import { AvailabilitySchema, OfferListSchema, RiderJobListSchema, WalletSchema, type RiderJob, type RiderOffer, type RiderWallet } from "./schemas";

export interface RiderState {
  online: boolean;
  jobs: RiderJob[];
  offers: RiderOffer[];
}

async function header(): Promise<string> {
  const cookieHeader = await accessCookieHeader();
  if (!cookieHeader) throw new ApiError(401, "UNAUTHENTICATED", null);
  return cookieHeader;
}

/** Null when the person is not an active rider (403 NOT_A_RIDER). Once per request. */
export const getRiderState = cache(async (): Promise<RiderState | null> => {
  const cookieHeader = await header();
  try {
    const [availability, jobs, offers] = await Promise.all([
      apiRequest({ path: "/rider/availability", schema: AvailabilitySchema, cookieHeader }),
      apiRequest({ path: "/rider/jobs", schema: RiderJobListSchema, cookieHeader }),
      apiRequest({ path: "/rider/offers", schema: OfferListSchema, cookieHeader }),
    ]);
    return { online: availability.online, jobs: jobs.items, offers: offers.items };
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return null;
    throw error;
  }
});

export async function getRiderWallet(): Promise<RiderWallet | null> {
  try {
    return (await apiRequest({ path: "/rider/wallet", schema: WalletSchema, cookieHeader: await header() })).wallet;
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return null;
    throw error;
  }
}
