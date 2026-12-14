import { notFound } from "next/navigation";

/**
 * Unknown paths inside a locale (/en/no-such-page) render [locale]/not-found.tsx
 * in that language instead of Next's default unstyled 404.
 */
export default function CatchAll() {
  notFound();
}
