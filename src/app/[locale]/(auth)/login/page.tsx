import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { SignInFlow } from "@/components/auth/SignInFlow";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { Badge, Card, ConditionBadge, Money, Spinner } from "@/components/ui";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: (await getDictionary(locale)).auth.signInTitle, robots: { index: false, follow: false } };
}

const delay = (ms: number) => ({ "--rise-delay": `${ms}ms` }) as CSSProperties;

function Check() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-accent-bright">
      <path d="M4 10.5l3.5 3.5L16 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** What Dawarly does, at a glance: one part, three shops' prices. Decorative (the landing page's preview). */
function PricePreview({ locale, t }: { locale: Locale; t: Messages }) {
  const h = t.landing.hero;
  const offers = [
    { piastres: 18_500, condition: "new" as const },
    { piastres: 15_000, condition: "new" as const },
    { piastres: 9_000, condition: "used" as const },
  ];
  return (
    <div aria-hidden="true" className="relative w-full max-w-sm">
      <div className="absolute -inset-6 rounded-lg bg-accent/20 blur-3xl" />
      <Card className="float-slow relative flex flex-col gap-3 p-5 text-fg shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-fg-muted">{h.previewVehicle}</span>
          <Badge>{h.previewLabel}</Badge>
        </div>
        <p className="text-xl font-bold">{h.previewPart}</p>
        <p className="text-sm text-fg-muted">{h.previewShops}</p>
        <ul className="flex flex-col divide-y divide-border">
          {offers.map((offer, i) => (
            <li key={i} className="flex items-center justify-between py-2">
              <ConditionBadge condition={offer.condition} label={t.condition[offer.condition]} />
              <span className="font-medium">
                <Money piastres={offer.piastres} locale={locale} />
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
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
        className="auth-backdrop relative isolate flex flex-col overflow-hidden text-brand-fg md:min-h-dvh"
      >
        <div aria-hidden="true" className="auth-grid absolute inset-0 -z-10" />
        {/* Pinned left to right in both languages: the brand at the far left, the switch (phones) at the far right. */}
        <div dir="ltr" className="flex min-h-16 items-center justify-between gap-4 px-6 md:px-10">
          <Link href="/" dir="auto" className="text-xl font-bold text-brand-fg">
            {t.common.brand}
          </Link>
          {/* On phones the switch lives in this band; on wider screens, above the form. */}
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} tone="inverse" className="-me-3 md:hidden" />
        </div>

        <div className="hidden flex-1 items-center justify-center px-10 py-4 md:flex">
          <PricePreview locale={locale} t={t} />
        </div>

        <div className="flex max-w-lg flex-col gap-3 px-6 pt-4 pb-8 md:px-10 md:pb-10">
          <p className="rise-in text-sm font-medium tracking-wide text-accent-bright">{s.eyebrow}</p>
          <h2 id="showcase-title" className="rise-in text-xl font-bold md:text-2xl xl:text-3xl" style={delay(80)}>
            {s.title}
          </h2>
          <p className="rise-in hidden text-brand-fg/80 md:block" style={delay(160)}>
            {s.body}
          </p>
          <ul className="rise-in hidden flex-col gap-2 md:flex" style={delay(240)}>
            {s.points.map((point) => (
              <li key={point} className="flex items-center gap-2 text-sm text-brand-fg/90">
                <Check />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div dir={locale === "ar" ? "rtl" : "ltr"} className="flex flex-col bg-bg">
        {/* The switch at the far right in both languages. */}
        <header dir="ltr" className="hidden min-h-16 items-center justify-end px-4 md:flex md:px-10">
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />
        </header>
        <main id="main" className="flex flex-1 items-start justify-center px-4 pt-8 pb-12 md:items-center md:pt-0">
          {/* nShare: a 592px card (radius 24) holding the eyebrow, the title and the form. */}
          <div className="rise-in flex w-full max-w-[592px] flex-col" style={delay(120)}>
            <Card className="flex flex-col gap-6 rounded-xl p-6 md:p-10">
              <div className="flex flex-col gap-1">
                <p className="eyebrow text-brand-ink">{t.auth.welcome}</p>
                <h1 className="text-3xl font-extrabold">{t.auth.signInTitle}</h1>
              </div>
              <Suspense fallback={<Spinner label={t.auth.checking} />}>
                <SignInFlow locale={locale} text={t.auth} errors={t.errors} twoFactor={{ text: t.controlPlane.twoFactor, errors: t.errors }} />
              </Suspense>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
