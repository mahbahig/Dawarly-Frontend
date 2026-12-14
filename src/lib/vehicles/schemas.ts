import { z } from "zod";

/** Vehicle tree and garage shapes from the API (Backend spec B06). */
export const VEHICLE_TYPES = ["car", "motorcycle"] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

const Names = { nameEn: z.string(), nameAr: z.string() };

export const MakeSchema = z.object({ id: z.string(), vehicleType: z.enum(VEHICLE_TYPES), slug: z.string(), ...Names });
export const ModelSchema = z.object({ id: z.string(), makeId: z.string(), slug: z.string(), ...Names });
export const VariantSchema = z.object({
  id: z.string(),
  slug: z.string(),
  ...Names,
  engineCc: z.number().nullable(),
  fuel: z.string().nullable(),
  transmission: z.string().nullable(),
});
export const GenerationSchema = z.object({
  id: z.string(),
  modelId: z.string(),
  slug: z.string(),
  ...Names,
  yearFrom: z.number().int(),
  yearTo: z.number().int().nullable(),
  bodyType: z.string().nullable(),
  variants: z.array(VariantSchema),
});
export type Make = z.infer<typeof MakeSchema>;
export type Model = z.infer<typeof ModelSchema>;
export type Generation = z.infer<typeof GenerationSchema>;
export type Variant = z.infer<typeof VariantSchema>;

export const itemsOf = <T extends z.ZodType>(item: T) => z.object({ items: z.array(item) });

const NamedRef = z.object({ id: z.string(), ...Names });
export const GarageVehicleSchema = z.object({
  id: z.string(),
  vehicleType: z.enum(VEHICLE_TYPES),
  make: NamedRef,
  model: NamedRef,
  generation: NamedRef.extend({ yearFrom: z.number().int(), yearTo: z.number().int().nullable() }),
  variant: NamedRef.nullable(),
  year: z.number().int(),
  nickname: z.string().nullable(),
  plate: z.string().nullable(),
  mileageKm: z.number().int().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
});
export type GarageVehicle = z.infer<typeof GarageVehicleSchema>;
export const GarageVehicleResponseSchema = z.object({ vehicle: GarageVehicleSchema });
