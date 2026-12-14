import { notFound } from "next/navigation";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** Placeholder until the landing page (F3). */
export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);

  return (
    <>
      <header className="mx-auto flex w-full max-w-(--container-max) items-center justify-between px-4 py-3">
        <span className="text-xl font-bold text-brand">{t.common.brand}</span>
        <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />
      </header>
      <main
        id="main"
        className="mx-auto flex w-full max-w-(--container-max) flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center"
      >
        <h1 className="text-3xl font-bold text-brand">{t.home.title}</h1>
        <p className="text-lg text-fg-muted">{t.home.tagline}</p>
        <p className="text-sm text-fg-muted">{t.common.comingSoon}</p>
      </main>
    </>
  );
}
