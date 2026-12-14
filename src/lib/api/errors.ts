import { z } from "zod";

/** The Backend's only error shape: `{ code, message, requestId, details? }`. */
export const ApiErrorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
  requestId: z.string().nullable(),
  details: z.array(z.object({ path: z.string(), issue: z.string() })).optional(),
});

export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;

/** Codes the Frontend creates itself, for failures that never reached the API. */
export const CLIENT_ERROR_CODES = {
  network: "NETWORK_ERROR",
  invalidResponse: "INVALID_RESPONSE",
} as const;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly requestId: string | null,
    readonly details: ApiErrorBody["details"] = undefined,
  ) {
    super(code);
    this.name = "ApiError";
  }

  /** Field-level problems keyed by path, for showing errors next to inputs. */
  fieldIssues(): Record<string, string> {
    return Object.fromEntries((this.details ?? []).map((d) => [d.path, d.issue]));
  }
}
