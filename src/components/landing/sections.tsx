import { BadgeCheck, CarFront, CheckCircle2, ClipboardCheck, HandCoins, KeyRound, Layers, PackageCheck, Scale, Search, ShieldCheck, Store, Truck, Wallet } from "lucide-react";
import Link from "next/link";
import { PublicHeader } from "@/components/shell/PublicHeader";
import { Badge, ButtonLink, ConditionBadge, Money } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ALEXANDRIA_AREAS } from "@/lib/leads/areas";
import { SHOP_TYPES, VEHICLE_TYPES } from "@/lib/leads/leads";
import { LeadForm, type LeadFormText } from "./LeadForm";

type Props = { locale: Locale; t: Messages };

const container = "mx-auto w-full max-w-(--container-max) px-4 md:px-8";

/** A section heading: small eyebrow, the title, an optional intro. */
function Heading({ id, eyebrow, title, intro, center = false }: { id: string; eyebrow?: string; title: string; intro?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto flex max-w-2xl flex-col items-center gap-3 text-center" : "flex max-w-2xl flex-col gap-3"}>
      {eyebrow && <p className="text-sm font-semibold text-accent">{eyebrow}</p>}
      <h2 id={id} className="text-2xl font-semibold text-fg md:text-3xl">
        {title}
      </h2>
      {intro && <p className="text-lg text-fg-muted">{intro}</p>}
    </div>
  );
}

export function SiteHeader({ locale, t }: Props) {
  return (
    <PublicHeader
      locale={locale}
      t={t}
      links={[
        { href: "#how", label: t.landing.buyers.title },
        { href: "#shops", label: t.landing.nav.shops },
        { href: "#riders", label: t.landing.nav.riders },
        { href: "#faq", label: t.landing.nav.faq },
      ]}
    />
  );
}

/** Hero: what Dawarly is, a real search box (GET /search), and an illustrated example of a part page. */
export function Hero({ locale, t }: Props) {
  const h = t.landing.hero;
  const home = t.landing.home;
  return (
    <section aria-labelledby="hero-title" className="auth-backdrop relative overflow-hidden text-white">
      <div aria-hidden="true" className="auth-grid absolute inset-0" />
      <div className={`${container} relative grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.15fr_1fr]`}>
        <div className="flex flex-col gap-6">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm font-medium">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            {h.badge}
          </span>
          <h1 id="hero-title" className="text-3xl leading-tight font-bold md:text-4xl">
            {h.title}
          </h1>
          <p className="max-w-xl text-lg text-white/80">{h.subtitle}</p>
          <form action="/search" method="get" role="search" className="flex w-full max-w-xl flex-col gap-2 sm:flex-row">
            <label htmlFor="hero-q" className="sr-only">
              {home.searchLabel}
            </label>
            <div className="relative flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3 my-auto size-5 text-fg-subtle" />
              <input
                id="hero-q"
                name="q"
                type="search"
                required
                maxLength={100}
                placeholder={home.searchPlaceholder}
                className="h-12 w-full rounded-lg border border-transparent bg-surface ps-11 pe-3 text-base text-fg shadow-md focus-visible:outline-2 focus-visible:outline-accent"
              />
            </div>
            <button type="submit" className="h-12 rounded-lg bg-accent px-6 font-semibold text-accent-fg shadow-md transition-opacity hover:opacity-90">
              {home.searchSubmit}
            </button>
          </form>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
            <a href="#shops" className="inline-flex items-center gap-1.5 font-medium text-white underline-offset-4 hover:underline">
              <Store aria-hidden="true" className="size-4" />
              {home.shopsCta}
            </a>
            <a href="#riders" className="inline-flex items-center gap-1.5 font-medium text-white underline-offset-4 hover:underline">
              <Truck aria-hidden="true" className="size-4" />
              {home.ridersCta}
            </a>
          </div>
        </div>
        <ExampleCard locale={locale} t={t} />
      </div>
    </section>
  );
}

/** An illustration of a part page, labelled as an example (not live data). */
function ExampleCard({ locale, t }: Props) {
  const h = t.landing.hero;
  const rows = [
    { condition: "new" as const, price: 18500 },
    { condition: "new" as const, price: 15000 },
    { condition: "used" as const, price: 9000 },
  ];
  return (
    <figure aria-label={t.landing.home.exampleLabel} className="float-slow mx-auto w-full max-w-sm rounded-xl border border-border bg-surface p-5 text-fg shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm text-fg-muted">
          <CarFront aria-hidden="true" className="size-4" />
          {h.previewVehicle}
        </span>
        <Badge>{t.landing.home.exampleLabel}</Badge>
      </div>
      <p className="mt-3 text-xl font-semibold">{h.previewPart}</p>
      <p className="text-sm text-fg-muted">{h.previewShops}</p>
      <ul className="mt-4 divide-y divide-border">
        {rows.map((row, i) => (
          <li key={i} className="flex items-center justify-between py-2.5">
            <ConditionBadge condition={row.condition} label={t.condition[row.condition]} />
            <Money piastres={row.price} locale={locale} />
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** The three rules buyers can rely on. */
export function Pillars({ t }: Props) {
  const icons = [BadgeCheck, CarFront, HandCoins];
  return (
    <section aria-label={t.landing.home.benefits.eyebrow} className="border-b border-border bg-surface">
      <div className={`${container} grid gap-8 py-12 md:grid-cols-3`}>
        {t.landing.home.pillars.map((pillar, i) => {
          const Icon = icons[i];
          return (
            <div key={pillar.title} className="flex gap-4">
              <span aria-hidden="true" className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Icon className="size-5" />
              </span>
              <div>
                <h3 className="font-semibold">{pillar.title}</h3>
                <p className="mt-1 text-sm text-fg-muted">{pillar.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HowItWorks({ t }: Props) {
  return (
    <section id="how" aria-labelledby="how-title" className="py-20">
      <div className={`${container} flex flex-col gap-12`}>
        <Heading id="how-title" title={t.landing.buyers.title} center />
        <ol className="grid gap-6 md:grid-cols-3">
          {t.landing.buyers.steps.map((step, i) => (
            <li key={step.title} className="relative flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 shadow-xs">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-fg tabular">{i + 1}</span>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="text-fg-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function BuyerBenefits({ t }: Props) {
  const b = t.landing.home.benefits;
  const icons = [Scale, Search, Layers, PackageCheck];
  return (
    <section aria-labelledby="benefits-title" className="border-y border-border bg-surface py-20">
      <div className={`${container} grid gap-12 lg:grid-cols-[1fr_1.4fr]`}>
        <div className="flex flex-col gap-6">
          <Heading id="benefits-title" eyebrow={b.eyebrow} title={b.title} />
          <ButtonLink href="/search" size="lg" icon={<Search aria-hidden="true" className="size-4" />} className="self-start">
            {t.landing.home.ctaBuyer}
          </ButtonLink>
        </div>
        <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
          {b.items.map((item, i) => {
            const Icon = icons[i];
            return (
              <li key={item.title} className="flex flex-col gap-2">
                <Icon aria-hidden="true" className="size-5 text-brand" />
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-fg-muted">{item.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function TrustAndDelivery({ t }: Props) {
  const trust = t.landing.home.trust;
  const delivery = t.landing.home.delivery;
  const trustIcons = [ShieldCheck, KeyRound, Wallet];
  const stepIcons = [ClipboardCheck, Truck, CheckCircle2];
  return (
    <section aria-labelledby="trust-title" className="py-20">
      <div className={`${container} grid gap-16 lg:grid-cols-2`}>
        <div className="flex flex-col gap-8">
          <Heading id="trust-title" eyebrow={trust.eyebrow} title={trust.title} />
          <ul className="flex flex-col gap-6">
            {trust.items.map((item, i) => {
              const Icon = trustIcons[i];
              return (
                <li key={item.title} className="flex gap-4">
                  <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-1 text-fg-muted">{item.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex flex-col gap-8 rounded-xl border border-border bg-surface p-6 shadow-xs md:p-8">
          <Heading id="delivery-title" eyebrow={delivery.eyebrow} title={delivery.title} />
          <ol className="flex flex-col">
            {delivery.steps.map((step, i) => {
              const Icon = stepIcons[i];
              const last = i === delivery.steps.length - 1;
              return (
                <li key={step.title} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <Icon className="size-4.5" />
                    </span>
                    {!last && <span aria-hidden="true" className="my-1 w-px flex-1 bg-border" />}
                  </div>
                  <div className={last ? "" : "pb-6"}>
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="mt-1 text-fg-muted">{step.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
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

function SignUpSection({ id, locale, t, section, kind }: Props & { id: string; section: Messages["landing"]["shops"]; kind: "shop" | "rider" }) {
  const areas = ALEXANDRIA_AREAS.map((a) => ({ value: a.value, label: locale === "ar" ? a.ar : a.value }));
  const Icon = kind === "shop" ? Store : Truck;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={kind === "shop" ? "border-t border-border bg-surface py-20" : "py-20"}>
      <div className={`${container} grid items-start gap-12 lg:grid-cols-2`}>
        <div className="flex flex-col gap-6">
          <span aria-hidden="true" className="inline-flex size-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Icon className="size-6" />
          </span>
          <Heading id={`${id}-title`} title={section.title} intro={section.intro} />
          <ul className="flex flex-col gap-3">
            {section.points.map((point) => (
              <li key={point} className="flex gap-3">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm md:p-8">
          <h3 className="mb-5 text-xl font-semibold">{section.formTitle}</h3>
          <LeadForm
            kind={kind}
            locale={locale}
            text={formText(t, section.formTitle)}
            areas={areas}
            shopTypes={SHOP_TYPES.map((v) => ({ value: v, label: t.leads.shopTypes[v] }))}
            vehicleTypes={VEHICLE_TYPES.map((v) => ({ value: v, label: t.leads.vehicleTypes[v] }))}
          />
        </div>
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
    <section aria-labelledby="pilot-title" className="border-y border-border bg-brand-soft py-14">
      <div className={`${container} flex flex-col items-start justify-between gap-6 md:flex-row md:items-center`}>
        <div className="flex max-w-2xl flex-col gap-2">
          <h2 id="pilot-title" className="text-xl font-semibold text-fg md:text-2xl">
            {t.landing.pilot.title}
          </h2>
          <p className="text-fg-muted">{t.landing.pilot.body}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/#shops">{t.landing.home.shopsCta}</ButtonLink>
          <ButtonLink href="/#riders" variant="secondary">
            {t.landing.home.ridersCta}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

/** Questions and answers; native disclosure, works without JavaScript. */
export function Faq({ t }: Props) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="py-20">
      <div className={`${container} grid gap-10 lg:grid-cols-[1fr_1.6fr]`}>
        <Heading id="faq-title" title={t.landing.faq.title} />
        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          {t.landing.faq.items.map((item) => (
            <details key={item.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden="true" className="text-xl leading-none text-fg-subtle transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-fg-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter({ t }: Pick<Props, "t">) {
  const h = t.landing.home;
  const year = 2026;
  const linkClass = "text-sm text-fg-muted hover:text-fg";
  return (
    <footer className="border-t border-border bg-surface">
      <div className={`${container} grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className="flex flex-col gap-3 lg:col-span-2">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brand">
            <span aria-hidden="true" className="inline-flex size-8 items-center justify-center rounded-md bg-brand text-sm font-bold text-brand-fg">
              {t.common.brand.slice(0, 1)}
            </span>
            {t.common.brand}
          </Link>
          <p className="max-w-sm text-sm text-fg-muted">{h.footerAbout}</p>
        </div>
        <nav aria-label={h.footerProduct} className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{h.footerProduct}</p>
          <Link href="/search" className={linkClass}>
            {t.search.navLabel}
          </Link>
          <a href="#how" className={linkClass}>
            {t.landing.buyers.title}
          </a>
          <a href="#faq" className={linkClass}>
            {t.landing.nav.faq}
          </a>
        </nav>
        <nav aria-label={h.footerJoin} className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{h.footerJoin}</p>
          <a href="#shops" className={linkClass}>
            {h.shopsCta}
          </a>
          <a href="#riders" className={linkClass}>
            {h.ridersCta}
          </a>
          <Link href="/login" className={linkClass}>
            {t.shell.user.signIn}
          </Link>
        </nav>
      </div>
      <div className="border-t border-border">
        <p className={`${container} py-5 text-sm text-fg-muted`}>
          © {year} {t.common.brand} · {t.landing.footer.city} · {t.landing.footer.rights}
        </p>
      </div>
    </footer>
  );
}
