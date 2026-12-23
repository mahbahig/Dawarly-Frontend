import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DemoAccounts } from "@/components/auth/DemoAccounts";
import { SignInFlow } from "@/components/auth/SignInFlow";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { Logo } from "@/components/brand/Logo";
import { Card, Spinner } from "@/components/ui";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: (await getDictionary(locale)).auth.signInTitle, robots: { index: false, follow: false } };
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-accent-bright">
      <path d="M4 10.5l3.5 3.5L16 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Phone and password sign-in (F4), at /login. A split screen with the brand
 * showcase on the left and the form card on the right in both languages (a
 * band above the form on phones). Static shell; the form reads `?next=` in
 * the browser.
 */
export default async function LoginPage({ params }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  const s = t.auth.showcase;
  return (
    // Columns are pinned left to right (the showcase stays on the left in Arabic too); each side keeps the page direction inside.
    <div className="grid flex-1 grid-cols-1 md:min-h-dvh md:grid-cols-[39%_minmax(0,1fr)] 2xl:grid-cols-[46%_minmax(0,1fr)] md:[direction:ltr]">
      <aside
        dir={locale === "ar" ? "rtl" : "ltr"}
        aria-labelledby="showcase-title"
        className="auth-backdrop relative isolate flex flex-col overflow-hidden text-shell-fg md:min-h-dvh"
      >
        {/* Pinned left to right in both languages: the brand at the far left, the switch (phones) at the far right. */}
        <div dir="ltr" className="flex min-h-16 items-center justify-between gap-4 px-6 md:px-10">
          <Link href="/" className="rounded-md">
            <Logo tone="dark" />
          </Link>
          {/* On phones the switch lives in this band; on wider screens, above the form. */}
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} tone="inverse" className="-me-3 md:hidden" />
        </div>

        <div className="hidden flex-1 md:block" />

        <div className="flex max-w-lg flex-col gap-3 px-6 pt-4 pb-8 md:px-10 md:pb-14">
          <p className="text-sm font-medium text-shell-muted">{s.eyebrow}</p>
          <h2 id="showcase-title" className="text-2xl font-bold md:text-3xl xl:text-4xl">
            {s.title}
          </h2>
          <p className="hidden text-shell-muted md:block">
            {s.body}
          </p>
          <ul className="hidden flex-col gap-2 md:flex">
            {s.points.map((point) => (
              <li key={point} className="flex items-center gap-2 text-sm text-shell-fg">
                <Check />
                {point}
              </li>
            ))}
          </ul>
        </div>
        {/* The lane line along the panel's foot (the road from the landing page). */}
        <span aria-hidden="true" className="hidden h-0 border-t-2 border-dashed border-accent-bright md:mx-10 md:mb-8 md:block" />
      </aside>

      <div dir={locale === "ar" ? "rtl" : "ltr"} className="flex flex-col bg-bg">
        {/* The switch at the far right in both languages. */}
        <header dir="ltr" className="hidden min-h-16 items-center justify-end px-4 md:flex md:px-10">
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />
        </header>
        <main id="main" className="flex flex-1 items-start justify-center px-4 pt-8 pb-12 md:items-center md:pt-0">
          <div className="flex w-full max-w-[480px] flex-col">
            <Card className="flex flex-col gap-6 p-6 md:p-8">
              <div className="flex flex-col gap-1">
                <p className="text-sm text-fg-muted">{t.auth.welcome}</p>
                <h1 className="text-3xl font-bold">{t.auth.signInTitle}</h1>
              </div>
              <Suspense fallback={<Spinner label={t.auth.checking} />}>
                <SignInFlow locale={locale} text={t.auth} errors={t.errors} twoFactor={{ text: t.controlPlane.twoFactor, errors: t.errors }} />
              </Suspense>
            </Card>
            {/* Test deployments only: renders nothing unless the API offers demo accounts. */}
            <Suspense fallback={null}>
              <div className="mt-4 empty:hidden">
                <DemoAccounts text={t.auth.demo} errors={t.errors} />
              </div>
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
