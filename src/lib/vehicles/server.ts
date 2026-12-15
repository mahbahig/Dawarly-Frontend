import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader } from "@/lib/auth/server";
import { GarageVehicleSchema, MakeSchema, itemsOf, type GarageVehicle, type Make } from "./schemas";

/** The signed-in user's garage, once per request. Empty when signed out. */
export const getGarage = cache(async (): Promise<GarageVehicle[]> => {
  const header = await accessCookieHeader();
  if (!header) return [];
  try {
    return (await apiRequest({ path: "/me/vehicles", schema: itemsOf(GarageVehicleSchema), cookieHeader: header })).items;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return [];
    throw error;
  }
});

/** The makes of one vehicle type (public, changes rarely: cached for hours). */
export async function getMakes(type: Make["vehicleType"]): Promise<Make[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("vehicle-makes");
  return (await apiRequest({ path: "/vehicles/makes", query: { type }, schema: itemsOf(MakeSchema) })).items;
}
