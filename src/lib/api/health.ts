import { z } from "zod";
import { apiRequest } from "./client";

/** Contract for GET /v1/health (Backend B1). */
export const HealthReportSchema = z.object({
  status: z.enum(["ok", "error"]),
  checks: z.object({
    database: z.enum(["up", "down"]),
    redis: z.enum(["up", "down"]),
  }),
});

export type HealthReport = z.infer<typeof HealthReportSchema>;

export function getHealth(signal?: AbortSignal): Promise<HealthReport> {
  return apiRequest({ path: "/health", schema: HealthReportSchema, signal });
}
