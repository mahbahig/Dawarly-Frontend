import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/shell/PublicHeader";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** Public catalog pages (search, parts): the storefront header; indexable. */
export default async function BrowseLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <PublicHeader locale={locale} t={t} />
      <main id="main" className="mx-auto flex w-full max-w-(--container-wide) flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        {children}
      </main>
    </>
  );
}
