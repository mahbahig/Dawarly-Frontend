import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import {
  GarageVehicleResponseSchema,
  GenerationSchema,
  MakeSchema,
  ModelSchema,
  itemsOf,
  type GarageVehicle,
  type Generation,
  type Make,
  type Model,
  type VehicleType,
} from "./schemas";

// Tree: public, the API caches it.

export async function listMakes(type: VehicleType, signal?: AbortSignal): Promise<Make[]> {
  return (await apiRequest({ path: "/vehicles/makes", query: { type }, schema: itemsOf(MakeSchema), signal })).items;
}

export async function listModels(makeId: string, signal?: AbortSignal): Promise<Model[]> {
  return (await apiRequest({ path: `/vehicles/makes/${encodeURIComponent(makeId)}/models`, schema: itemsOf(ModelSchema), signal }))
    .items;
}

export async function listGenerations(modelId: string, signal?: AbortSignal): Promise<Generation[]> {
  return (
    await apiRequest({
      path: `/vehicles/models/${encodeURIComponent(modelId)}/generations`,
      schema: itemsOf(GenerationSchema),
      signal,
    })
  ).items;
}

// Garage: needs a session.

export interface NewVehicle {
  generationId: string;
  variantId: string | null;
  year: number;
}

export interface VehiclePatch {
  nickname?: string;
  plate?: string;
  mileageKm?: number | null;
}

const vehiclePath = (id: string) => `/me/vehicles/${encodeURIComponent(id)}`;

export async function addVehicle(input: NewVehicle): Promise<GarageVehicle> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "POST", path: "/me/vehicles", body: input, schema: GarageVehicleResponseSchema }),
    )
  ).vehicle;
}

export async function updateVehicle(id: string, patch: VehiclePatch): Promise<GarageVehicle> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "PATCH", path: vehiclePath(id), body: patch, schema: GarageVehicleResponseSchema }),
    )
  ).vehicle;
}

export async function activateVehicle(id: string): Promise<GarageVehicle> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "POST", path: `${vehiclePath(id)}/activate`, schema: GarageVehicleResponseSchema }),
    )
  ).vehicle;
}

export async function removeVehicle(id: string): Promise<void> {
  await withSessionRefresh(() => apiRequest({ method: "DELETE", path: vehiclePath(id), schema: z.undefined() }));
}
