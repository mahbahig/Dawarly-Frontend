import { z } from "zod";
import { apiBaseUrl, apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";

/**
 * Contract with Backend B14 (shop data exports): offers or orders as CSV,
 * Excel or JSON, made in the background. The list carries no links; a fresh,
 * short-lived link comes with one export, asked for when downloading.
 */
export const EXPORT_DATASETS = ["offers", "orders"] as const;
export const EXPORT_FORMATS = ["csv", "xlsx", "json"] as const;
export const EXPORT_STATUSES = ["queued", "running", "done", "failed", "expired"] as const;
export type ExportDataset = (typeof EXPORT_DATASETS)[number];
export type ExportFormat = (typeof EXPORT_FORMATS)[number];
/** File type names are the same in every language. */
export const FORMAT_LABEL: Record<ExportFormat, string> = { csv: "CSV", xlsx: "Excel", json: "JSON" };

export const ExportSchema = z.object({
  id: z.string(),
  dataset: z.enum(EXPORT_DATASETS),
  format: z.enum(EXPORT_FORMATS),
  filters: z.object({ from: z.string().optional(), to: z.string().optional() }).catch({}),
  status: z.enum(EXPORT_STATUSES),
  rowCount: z.number().int().nullable(),
  byteSize: z.number().int().nullable(),
  error: z.string().nullable(),
  createdAt: z.string(),
  finishedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  downloadUrl: z.string().startsWith("/v1/files/exports/").nullable(),
});
export type ShopExport = z.infer<typeof ExportSchema>;
export const ExportListSchema = z.object({ items: z.array(ExportSchema) });
const ExportResponseSchema = z.object({ export: ExportSchema });

/** Still being made: the page keeps re-reading itself. */
export const inProgress = (e: ShopExport) => e.status === "queued" || e.status === "running";
/** Done, and the file is still kept (links are made on demand). */
export const downloadable = (e: ShopExport, now = Date.now()) => e.status === "done" && (!e.expiresAt || Date.parse(e.expiresAt) > now);

export interface ExportRequest {
  dataset: ExportDataset;
  format: ExportFormat;
  from?: string;
  to?: string;
}

export async function requestExport(orgId: string, input: ExportRequest): Promise<ShopExport> {
  const body = input.dataset === "orders" ? input : { dataset: input.dataset, format: input.format };
  return (await withSessionRefresh(() => apiRequest({ method: "POST", path: `/orgs/${encodeURIComponent(orgId)}/exports`, body, schema: ExportResponseSchema }))).export;
}

/** A fresh download link (browser address), or null when the file is gone. */
export async function exportLink(orgId: string, exportId: string): Promise<string | null> {
  const e = (await withSessionRefresh(() => apiRequest({ path: `/orgs/${encodeURIComponent(orgId)}/exports/${encodeURIComponent(exportId)}`, schema: ExportResponseSchema }))).export;
  return e.downloadUrl ? `${apiBaseUrl()}${e.downloadUrl}` : null;
}
