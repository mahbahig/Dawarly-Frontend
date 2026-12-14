import { apiRequest } from "@/lib/api/client";
import { withSessionRefresh } from "@/lib/auth/api";
import { PartRequestResponseSchema } from "./schemas";

export interface NewPartRequest {
  query: string;
  description: string | null;
  categoryId: string | null;
  generationId: string | null;
  variantId: string | null;
  year: number | null;
}

/** From the browser: needs a session (Backend B10b). */
export async function createPartRequest(input: NewPartRequest) {
  return (
    await withSessionRefresh(() =>
      apiRequest({ method: "POST", path: "/me/part-requests", body: input, schema: PartRequestResponseSchema }),
    )
  ).request;
}
