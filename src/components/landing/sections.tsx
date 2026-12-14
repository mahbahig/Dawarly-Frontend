import Link from "next/link";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { Badge, Card, ConditionBadge, Money } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ALEXANDRIA_AREAS } from "@/lib/leads/areas";
import { SHOP_TYPES, VEHICLE_TYPES } from "@/lib/leads/leads";
import { LeadForm, type LeadFormText } from "./LeadForm";

type Props = { locale: Locale; t: Messages };

const container = "mx-auto w-full max-w-(--container-max) px-4";

export function SiteHeader({ locale, t }: Props) {
  const l = t.landing.nav;
  return (
    <header className="border-b border-border bg-surface">
      <div className={`${container} flex min-h-16 items-center justify-between gap-4`}>
        <Link href={`/${locale}`} className="text-xl font-bold text-brand">
          {t.common.brand}
        </Link>
        <nav aria-label={t.common.brand} className="hidden gap-1 md:flex">
          {(
            [
              ["#buyers", l.buyers],
              ["#shops", l.shops],
              ["#riders", l.riders],
              ["#faq", l.faq],
            ] as const
          ).map(([href, label]) => (
            <a key={href} href={href} className="inline-flex min-h-11 items-center rounded-md px-3 text-fg hover:bg-surface-muted">
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link href={`/${locale}/search`} className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-surface-muted">
            {t.search.navLabel}
          </Link>
          <Link href={`/${locale}/sign-in`} className="inline-flex min-h-11 items-center rounded-md px-3 font-medium text-brand hover:bg-surface-muted">
            {t.auth.signIn}
          </Link>
          <LanguageSwitch locale={locale} label={t.language.switchTo} switchLabel={t.language.switchLabel} />
        </div>
      </div>
    </header>
  );
}

export function Hero({ locale, t }: Props) {
  const h = t.landing.hero;
  const offers = [
    { piastres: 18_500, condition: "new" as const },
    { piastres: 15_000, condition: "new" as const },
    { piastres: 9_000, condition: "used" as const },
  ];
  return (
    <section aria-labelledby="hero-title" className="bg-surface">
      <div className={`${container} grid grid-cols-1 items-center gap-10 py-12 md:grid-cols-2 md:py-20`}>
        <div className="flex flex-col items-start gap-5">
          <Badge tone="info">{h.badge}</Badge>
          <h1 id="hero-title" className="text-3xl font-bold leading-tight text-fg md:text-4xl">
            {h.title}
          </h1>
          <p className="text-lg text-fg-muted">{h.subtitle}</p>
          <div className="flex flex-wrap gap-3">
            <a href="#shops" className="inline-flex min-h-12 items-center rounded-md bg-brand px-5 font-medium text-brand-fg hover:bg-brand-hover">
              {h.ctaShop}
            </a>
            <a href="#riders" className="inline-flex min-h-12 items-center rounded-md border border-border bg-surface px-5 font-medium text-fg hover:bg-surface-muted">
              {h.ctaRider}
            </a>
          </div>
        </div>
        <Card className="flex flex-col gap-3 p-5" aria-label={h.previewLabel}>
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
    </section>
  );
}

export function HowItWorks({ t }: Props) {
  const b = t.landing.buyers;
  return (
    <section id="buyers" aria-labelledby="buyers-title" className={`${container} py-16`}>
      <h2 id="buyers-title" className="mb-8 text-2xl font-bold">
        {b.title}
      </h2>
      <ol className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {b.steps.map((step, i) => (
          <li key={step.title} className="flex flex-col gap-2 rounded-md border border-border bg-surface p-5">
            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand font-bold text-brand-fg">
              {i + 1}
            </span>
            <h3 className="text-lg font-bold">{step.title}</h3>
            <p className="text-fg-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function formText(t: Messages, title: string): LeadFormText {
  return {
    title,
    fields: t.leads.fields,
    errors: t.leads.errors,
    submit: t.leads.submit,
    submitting: t.leads.submitting,
    successTitle: t.leads.successTitle,
    successBody: t.leads.successBody,
    apiErrors: t.errors,
  };
}

function SignUpSection({
  id,
  locale,
  t,
  section,
  kind,
}: Props & { id: string; section: Messages["landing"]["shops"]; kind: "shop" | "rider" }) {
  const areas = ALEXANDRIA_AREAS.map((a) => ({ value: a.value, label: locale === "ar" ? a.ar : a.value }));
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-border bg-surface">
      <div className={`${container} grid grid-cols-1 gap-10 py-16 md:grid-cols-2`}>
        <div className="flex flex-col gap-4">
          <h2 id={`${id}-title`} className="text-2xl font-bold">
            {section.title}
          </h2>
          <p className="text-lg text-fg-muted">{section.intro}</p>
          <ul className="flex flex-col gap-3">
            {section.points.map((point) => (
              <li key={point} className="flex gap-3">
                <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-accent" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <Card className="p-5">
          <h3 className="mb-4 text-xl font-bold">{section.formTitle}</h3>
          <LeadForm
            kind={kind}
            locale={locale}
            text={formText(t, section.formTitle)}
            areas={areas}
            shopTypes={SHOP_TYPES.map((v) => ({ value: v, label: t.leads.shopTypes[v] }))}
            vehicleTypes={VEHICLE_TYPES.map((v) => ({ value: v, label: t.leads.vehicleTypes[v] }))}
          />
        </Card>
      </div>
    </section>
  );
}

export function ForShops(props: Props) {
  return <SignUpSection {...props} id="shops" section={props.t.landing.shops} kind="shop" />;
}

export function ForRiders(props: Props) {
  return <SignUpSection {...props} id="riders" section={props.t.landing.riders} kind="rider" />;
}

export function Pilot({ t }: Props) {
  return (
    <section aria-labelledby="pilot-title" className="bg-brand text-brand-fg">
      <div className={`${container} flex flex-col gap-3 py-14`}>
        <h2 id="pilot-title" className="text-2xl font-bold">
          {t.landing.pilot.title}
        </h2>
        <p className="max-w-2xl text-lg">{t.landing.pilot.body}</p>
      </div>
    </section>
  );
}

export function Faq({ t }: Props) {
  return (
    <section id="faq" aria-labelledby="faq-title" className={`${container} py-16`}>
      <h2 id="faq-title" className="mb-6 text-2xl font-bold">
        {t.landing.faq.title}
      </h2>
      <div className="flex flex-col gap-3">
        {t.landing.faq.items.map((item) => (
          <details key={item.q} className="rounded-md border border-border bg-surface">
            <summary className="flex min-h-12 cursor-pointer items-center px-4 font-medium">{item.q}</summary>
            <p className="px-4 pb-4 text-fg-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function SiteFooter({ t }: Pick<Props, "t">) {
  return (
    <footer className="border-t border-border bg-surface">
      <div className={`${container} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-fg-muted`}>
        <p>
          © {t.common.brand}. {t.landing.footer.rights}. {t.landing.footer.city}
        </p>
      </div>
    </footer>
  );
}
