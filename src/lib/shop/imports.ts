import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { CONDITIONS, type OfferCondition } from "./schemas";

/** Contract with Backend B9 (stock import). */
export const MAPPING_FIELDS = ["sku", "name", "price", "quantity", "partNumber", "brand", "condition", "notes"] as const;
export type MappingField = (typeof MAPPING_FIELDS)[number];
export const REQUIRED_FIELDS: readonly MappingField[] = ["sku", "name", "price", "quantity"];
export type Mapping = { [K in MappingField]: K extends "sku" | "name" | "price" | "quantity" ? string : string | null };

const MappingSchema = z.object({
  sku: z.string(),
  name: z.string(),
  price: z.string(),
  quantity: z.string(),
  partNumber: z.string().nullable(),
  brand: z.string().nullable(),
  condition: z.string().nullable(),
  notes: z.string().nullable(),
});

export const SyncSourceSchema = z.object({
  id: z.string(),
  kind: z.enum(["upload", "google_sheet"]),
  name: z.string(),
  branchId: z.string(),
  sheetUrl: z.string().nullable(),
  mapping: MappingSchema,
  defaultCondition: z.enum(CONDITIONS),
  isActive: z.boolean(),
  lastRunAt: z.string().nullable(),
  createdAt: z.string(),
});
export type SyncSource = z.infer<typeof SyncSourceSchema>;

const Counts = z.object({
  rowsRead: z.number().int(),
  created: z.number().int(),
  updated: z.number().int(),
  unchanged: z.number().int(),
  zeroed: z.number().int(),
  matched: z.number().int(),
  unmatched: z.number().int(),
  errors: z.number().int(),
});

export const RowErrorSchema = z.object({ line: z.number().int(), field: z.enum(MAPPING_FIELDS), problem: z.string() });
export type RowError = z.infer<typeof RowErrorSchema>;

export const SyncRunSchema = z.object({
  id: z.string(),
  sourceId: z.string(),
  trigger: z.enum(["upload", "manual", "schedule"]),
  status: z.enum(["queued", "running", "succeeded", "failed"]),
  file: z.object({ name: z.string().nullable(), bytes: z.number().int().nullable() }).nullable(),
  counts: Counts,
  failure: z.object({ code: z.string(), details: z.record(z.string(), z.unknown()) }).nullable(),
  /** Only on the detailed view: the first 200 row errors (the count is always complete). */
  errors: z.array(RowErrorSchema).optional(),
  createdAt: z.string(),
  finishedAt: z.string().nullable(),
});
export type SyncRun = z.infer<typeof SyncRunSchema>;

export const SourceListSchema = z.object({ items: z.array(SyncSourceSchema) });
export const SourceResponseSchema = z.object({ source: SyncSourceSchema });
export const RunPageSchema = z.object({ items: z.array(SyncRunSchema), nextCursor: z.string().nullable() });
export const RunResponseSchema = z.object({ run: SyncRunSchema });

/** The API's limit (Backend IMPORT_LIMITS.maxFileBytes); checked here only to answer sooner. */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export interface NewSource {
  name: string;
  kind: "upload" | "google_sheet";
  branchId: string;
  sheetUrl: string | null;
  mapping: Mapping;
  defaultCondition: OfferCondition;
}

const base = (orgId: string) => `/orgs/${encodeURIComponent(orgId)}`;

// Browser calls (the API checks offers.write on each).

export async function createSource(orgId: string, input: NewSource): Promise<SyncSource> {
  return (await withSessionRefresh(() => apiRequest({ method: "POST", path: `${base(orgId)}/sync-sources`, body: input, schema: SourceResponseSchema }))).source;
}

export async function setSourceActive(orgId: string, sourceId: string, isActive: boolean): Promise<SyncSource> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "PATCH", path: `${base(orgId)}/sync-sources/${encodeURIComponent(sourceId)}`, body: { isActive }, schema: SourceResponseSchema }),
    )
  ).source;
}

/** Sends a CSV or XLSX file; the import runs in the background. */
export async function uploadStockFile(orgId: string, sourceId: string, file: File): Promise<SyncRun> {
  return (
    await withSessionRefresh(() => {
      const form = new FormData();
      form.append("file", file);
      return apiRequest({ method: "POST", path: `${base(orgId)}/sync-sources/${encodeURIComponent(sourceId)}/uploads`, body: form, schema: RunResponseSchema });
    })
  ).run;
}

/** Reads a Google Sheet source now (it is also read on a schedule). */
export async function syncSheet(orgId: string, sourceId: string): Promise<SyncRun> {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "POST", path: `${base(orgId)}/sync-sources/${encodeURIComponent(sourceId)}/sync`, schema: RunResponseSchema }),
    )
  ).run;
}

/**
 * The header row of a CSV file, for choosing columns. Handles quotes, a BOM,
 * and comma, semicolon or tab separators (Excel in Arabic often saves with
 * semicolons). Excel files are not read here: the shop types the headers.
 */
export function csvHeaders(text: string): string[] {
  const firstLine = text.replace(/^﻿/, "").split(/\r?\n/).find((line) => line.trim() !== "") ?? "";
  const separator = [",", ";", "\t"].reduce((best, s) => (firstLine.split(s).length > firstLine.split(best).length ? s : best), ",");
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < firstLine.length; i++) {
    const c = firstLine[i];
    if (quoted) {
      if (c === '"' && firstLine[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === separator) {
      cells.push(cell.trim());
      cell = "";
    } else cell += c;
  }
  cells.push(cell.trim());
  return cells.filter((h) => h !== "").slice(0, 100);
}

/** Pre-selects the column whose header looks like each field (English or Arabic names). */
const GUESSES: Record<MappingField, RegExp> = {
  sku: /^(sku|code|item ?code|كود|الكود|رقم الصنف)$/i,
  name: /^(name|item|item name|title|description|الاسم|اسم الصنف|الصنف|البيان)$/i,
  price: /^(price|sale price|السعر|سعر البيع)$/i,
  quantity: /^(qty|quantity|stock|الكمية|الرصيد|المخزون)$/i,
  partNumber: /^(part ?no\.?|part number|oem|رقم القطعة)$/i,
  brand: /^(brand|make|الماركة)$/i,
  condition: /^(condition|الحالة)$/i,
  notes: /^(notes|remarks|ملاحظات)$/i,
};

export function guessMapping(headers: string[]): Partial<Record<MappingField, string>> {
  const guess: Partial<Record<MappingField, string>> = {};
  for (const field of MAPPING_FIELDS) {
    const found = headers.find((h) => GUESSES[field].test(h.trim()) && !Object.values(guess).includes(h));
    if (found) guess[field] = found;
  }
  return guess;
}
