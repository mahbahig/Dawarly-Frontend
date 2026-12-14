import "server-only";
import { cache } from "react";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { accessCookieHeader } from "@/lib/auth/server";
import { GarageVehicleSchema, itemsOf, type GarageVehicle } from "./schemas";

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
