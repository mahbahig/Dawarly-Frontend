import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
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
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-accent">
      <path d="M4 10.5l3.5 3.5L16 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Phone and one-time code (F4). A split screen: the Three.js showcase on the
 * reading-start side (a band above the form on phones), the form on the
 * other. Static shell; the form reads `?next=` in the browser.
 */
export default async function SignInPage({ params }: PageProps<"/[locale]/sign-in">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const s = t.auth.showcase;
  return (
    <div className="grid flex-1 grid-cols-1 md:min-h-dvh md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside aria-labelledby="showcase-title" className="auth-backdrop relative isolate flex min-h-64 flex-col overflow-hidden text-brand-fg md:min-h-dvh">
        <AuthShowcase className="absolute inset-0 -z-10" />
        {/* Keeps the text readable where it crosses the scene. */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-linear-to-t from-brand to-transparent" />
        <div className="flex min-h-16 items-center justify-between gap-4 px-6 md:px-10">
          <Link href="/" className="text-xl font-bold text-brand-fg">
            {t.common.brand}
          </Link>
          {/* On phones the switch lives in this band; on wider screens, above the form. */}
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} tone="inverse" className="-me-3 md:hidden" />
        </div>
        <div className="mt-auto flex max-w-lg flex-col gap-3 px-6 pb-6 md:gap-4 md:px-10 md:pb-12">
          <p className="rise-in text-sm font-medium tracking-wide text-accent">{s.eyebrow}</p>
          <h2 id="showcase-title" className="rise-in text-xl font-bold md:text-3xl" style={{ "--rise-delay": "80ms" } as React.CSSProperties}>
            {s.title}
          </h2>
          <p className="rise-in hidden text-lg text-brand-fg/80 md:block" style={{ "--rise-delay": "160ms" } as React.CSSProperties}>
            {s.body}
          </p>
          <ul className="rise-in hidden flex-col gap-2 md:flex" style={{ "--rise-delay": "240ms" } as React.CSSProperties}>
            {s.points.map((point) => (
              <li key={point} className="flex items-center gap-2 text-brand-fg/90">
                <Check />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="flex flex-col bg-bg">
        <header className="hidden min-h-16 items-center justify-end px-4 md:flex md:px-10">
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />
        </header>
        <main id="main" className="flex flex-1 items-start justify-center px-4 pb-12 pt-8 md:items-center md:pt-0">
          <div className="rise-in flex w-full max-w-md flex-col gap-6" style={{ "--rise-delay": "120ms" } as React.CSSProperties}>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-fg-muted">{t.auth.welcome}</p>
              <h1 className="text-3xl font-bold">{t.auth.signInTitle}</h1>
            </div>
            <Card className="flex flex-col gap-4 p-6 shadow-lg md:p-8">
              <Suspense fallback={<Spinner label={t.auth.checking} />}>
                <SignInFlow locale={locale} text={t.auth} errors={t.errors} />
              </Suspense>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
