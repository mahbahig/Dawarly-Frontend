import { ApiError } from "@/lib/api/errors";
import type { Locale } from "./config";
import type { Messages } from "./messages/ar";

const loaders: Record<Locale, () => Promise<Messages>> = {
  ar: () => import("./messages/ar").then((m) => m.ar),
  en: () => import("./messages/en").then((m) => m.en),
};

/**
 * Loads the messages for a locale. Call it in Server Components and pass the
 * strings a Client Component needs as props, so full dictionaries never ship to
 * the browser (node_modules/next/dist/docs/app/guides/internationalization.md).
 */
export function getDictionary(locale: Locale): Promise<Messages> {
  return loaders[locale]();
}

/** The translated message for an error from the API client. */
export function errorMessage(messages: Messages, error: unknown): string {
  const errors = messages.errors as Record<string, string>;
  if (error instanceof ApiError && error.code in errors) return errors[error.code];
  return errors.unknown;
}
