import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { AvailabilitySchema, OfferListSchema, RiderJobResponseSchema, type RiderJob, type RiderOffer } from "./schemas";

/** Browser calls for the rider app (B13). */
const NoContent = z.undefined();
const call = <T>(fn: () => Promise<T>) => withSessionRefresh(fn);

export async function setOnline(online: boolean): Promise<boolean> {
  return (await call(() => apiRequest({ method: "PUT", path: "/rider/availability", body: { online }, schema: AvailabilitySchema }))).online;
}

/** Only while online; the server keeps the last position in memory, never in the database. */
export async function sendLocation(latitude: number, longitude: number): Promise<void> {
  await call(() => apiRequest({ method: "PUT", path: "/rider/location", body: { latitude, longitude }, schema: NoContent }));
}

export async function fetchOffers(): Promise<RiderOffer[]> {
  return (await call(() => apiRequest({ path: "/rider/offers", schema: OfferListSchema }))).items;
}

export async function acceptOffer(offerId: string): Promise<RiderJob> {
  return (await call(() => apiRequest({ method: "POST", path: `/rider/offers/${encodeURIComponent(offerId)}/accept`, schema: RiderJobResponseSchema }))).job;
}

export async function declineOffer(offerId: string): Promise<void> {
  await call(() => apiRequest({ method: "POST", path: `/rider/offers/${encodeURIComponent(offerId)}/decline`, schema: NoContent }));
}

export type Handover = "pickup" | "deliver";

export async function handOver(jobId: string, step: Handover, code: string): Promise<RiderJob> {
  return (await call(() => apiRequest({ method: "POST", path: `/rider/jobs/${encodeURIComponent(jobId)}/${step}`, body: { code }, schema: RiderJobResponseSchema }))).job;
}

export async function reportRefusal(jobId: string, code: string, reason: string): Promise<RiderJob> {
  return (await call(() => apiRequest({ method: "POST", path: `/rider/jobs/${encodeURIComponent(jobId)}/refused`, body: { code, reason }, schema: RiderJobResponseSchema }))).job;
}
