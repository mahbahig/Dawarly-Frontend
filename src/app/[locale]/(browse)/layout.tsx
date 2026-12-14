import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/**
 * Public catalog pages (search, parts): the same app shell as signed-in pages
 * (sidebar on every app page), but indexable. The session parts of the shell
 * stream in Suspense, so the page content does not wait for them.
 */
export default async function BrowseLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <AppShell locale={locale} t={t}>
      {children}
    </AppShell>
  );
}
