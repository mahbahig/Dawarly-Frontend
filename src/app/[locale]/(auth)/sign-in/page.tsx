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

function Check() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4 shrink-0 text-accent">
      <path d="M4 10.5l3.5 3.5L16 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Phone and one-time code (F4). The card sits in the middle of the page,
 * horizontally and vertically, on the brand backdrop; the top bar floats
 * over it so it does not push the card off centre. Static shell; the form
 * reads `?next=` in the browser.
 */
export default async function SignInPage({ params }: PageProps<"/[locale]/sign-in">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="auth-backdrop relative isolate flex min-h-dvh flex-1 flex-col text-brand-fg">
      <div aria-hidden="true" className="auth-grid absolute inset-0 -z-10" />

      <header className="absolute inset-x-0 top-0 flex min-h-16 items-center justify-between gap-4 px-4 md:px-8">
        <Link href="/" className="text-xl font-bold text-brand-fg">
          {t.common.brand}
        </Link>
        <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} tone="inverse" className="-me-3" />
      </header>

      <main id="main" className="flex min-h-dvh flex-1 items-center justify-center px-4 py-20">
        <div className="rise-in flex w-full max-w-md flex-col items-center gap-6">
          <Card className="flex w-full flex-col gap-5 p-6 text-fg shadow-lg md:p-8">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-fg-muted">{t.auth.welcome}</p>
              <h1 className="text-3xl font-bold">{t.auth.signInTitle}</h1>
            </div>
            <Suspense fallback={<Spinner label={t.auth.checking} />}>
              <SignInFlow locale={locale} text={t.auth} errors={t.errors} />
            </Suspense>
          </Card>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-brand-fg/85">
            {t.auth.trustPoints.map((point) => (
              <li key={point} className="flex items-center gap-1.5">
                <Check />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
