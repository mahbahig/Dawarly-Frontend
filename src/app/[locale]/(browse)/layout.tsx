import { notFound } from "next/navigation";
import { AppHeader } from "@/components/auth/AppHeader";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** Public catalog pages (search, parts): same header as the app, but indexable. */
export default async function BrowseLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <AppHeader locale={locale} t={t} />
      <main id="main" className="mx-auto flex w-full max-w-(--container-max) flex-1 flex-col gap-6 px-4 py-8">
        {children}
      </main>
    </>
  );
}
