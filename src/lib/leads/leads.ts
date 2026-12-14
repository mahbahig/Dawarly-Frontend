import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { normalizeEgyptianMobile } from "@/lib/phone";
import type { Locale } from "@/lib/i18n/config";
import { ALEXANDRIA_AREAS } from "./areas";

export type LeadKind = "shop" | "rider";
export const SHOP_TYPES = ["parts_shop", "repair_shop", "both"] as const;
export const VEHICLE_TYPES = ["motorcycle", "car"] as const;

/** Raw form values, as strings from FormData. */
export interface LeadFormValues {
  name: string;
  phone: string;
  area: string;
  shopName?: string;
  shopType?: string;
  vehicleType?: string;
  consent: boolean;
  website: string;
}

export type LeadField = "name" | "phone" | "area" | "shopName" | "shopType" | "vehicleType" | "consent";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const areaValues = ALEXANDRIA_AREAS.map((a) => a.value) as [string, ...string[]];

/** Client-side checks, matching the API's rules (Backend spec B05). */
function schemaFor(kind: LeadKind) {
  const common = {
    name: text(2, 100),
    phone: z.string().refine((value) => normalizeEgyptianMobile(value) !== null),
    area: z.enum(areaValues),
    consent: z.literal(true),
  };
  return kind === "shop"
    ? z.object({ ...common, shopName: text(2, 120), shopType: z.enum(SHOP_TYPES) })
    : z.object({ ...common, vehicleType: z.enum(VEHICLE_TYPES) });
}

/** Fields with a problem, in form order. Empty when the form is valid. */
export function validateLead(kind: LeadKind, values: LeadFormValues): LeadField[] {
  const result = schemaFor(kind).safeParse(values);
  if (result.success) return [];
  const order: LeadField[] = ["name", "phone", "area", "shopName", "shopType", "vehicleType", "consent"];
  const bad = new Set(result.error.issues.map((issue) => String(issue.path[0]) as LeadField));
  return order.filter((field) => bad.has(field));
}

const LeadResponseSchema = z.object({ status: z.literal("received") });

/** Sends a valid form to `POST /v1/leads`. Throws ApiError on failure. */
export async function submitLead(kind: LeadKind, values: LeadFormValues, locale: Locale): Promise<void> {
  const body: Record<string, unknown> = {
    type: kind,
    name: values.name.trim(),
    phone: normalizeEgyptianMobile(values.phone) ?? values.phone,
    area: values.area,
    locale,
    consent: values.consent,
  };
  if (values.website) body.website = values.website;
  if (kind === "shop") {
    body.shopName = values.shopName?.trim();
    body.shopType = values.shopType;
  } else {
    body.vehicleType = values.vehicleType;
  }
  await apiRequest({ method: "POST", path: "/leads", body, schema: LeadResponseSchema });
}

/** Maps the API's field paths to form fields we can highlight. */
export function fieldsFromApiIssues(issues: Record<string, string>): LeadField[] {
  const known: LeadField[] = ["name", "phone", "area", "shopName", "shopType", "vehicleType", "consent"];
  return known.filter((field) => field in issues);
}
