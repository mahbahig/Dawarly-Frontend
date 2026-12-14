import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SignInFlow } from "@/components/auth/SignInFlow";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { Card, Spinner } from "@/components/ui";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[locale]/sign-in">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: (await getDictionary(locale)).auth.signInTitle, robots: { index: false, follow: false } };
}

/** Phone and one-time code (F4). Static shell; the form reads `?next=` in the browser. */
export default async function SignInPage({ params }: PageProps<"/[locale]/sign-in">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <header className="mx-auto flex min-h-16 w-full max-w-md items-center justify-between px-4">
        <Link href={`/${locale}`} className="text-xl font-bold text-brand">
          {t.common.brand}
        </Link>
        <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />
      </header>
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6">
        <Card className="flex flex-col gap-4 p-5">
          <h1 className="text-2xl font-bold">{t.auth.signInTitle}</h1>
          <Suspense fallback={<Spinner label={t.auth.checking} />}>
            <SignInFlow locale={locale} text={t.auth} errors={t.errors} />
          </Suspense>
        </Card>
      </main>
    </>
  );
}
