import Link from "next/link";
import { locale as rootLocale } from "next/root-params";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** 404 inside a locale, in that locale (node_modules/next/dist/docs/app/api-reference/functions/next-root-params.md). */
export default async function NotFound() {
  const value = await rootLocale();
  const locale = isLocale(value) ? value : DEFAULT_LOCALE;
  const t = await getDictionary(locale);

  return (
    <main id="main" className="mx-auto flex w-full max-w-(--container-max) flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-3xl font-semibold">{t.notFound.title}</h1>
      <p className="text-fg-muted">{t.notFound.description}</p>
      <Link href="/" className="btn-primary inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-medium text-brand-fg hover:bg-brand-hover">
        {t.common.backHome}
      </Link>
    </main>
  );
}
