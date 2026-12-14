import { z } from "zod";

/** The Backend's only error shape: `{ code, message, requestId, details? }`. */
export const ApiErrorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
  requestId: z.string().nullable(),
  // Validation details are { path, issue }; others carry their own fields (PRICE_CHANGED the new
  // totalPiastres, CART_CHANGED { offerId, problem, available }), so extra keys are kept.
  details: z.array(z.looseObject({ path: z.string().optional(), issue: z.string().optional() })).optional(),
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
    return Object.fromEntries((this.details ?? []).flatMap((d) => (d.path && d.issue ? [[d.path, d.issue]] : [])));
  }
}
