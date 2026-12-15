import { BadgeCheck, CarFront, CheckCircle2, ClipboardCheck, HandCoins, KeyRound, ShieldCheck, Store, Truck, Wallet } from "lucide-react";
import Link from "next/link";
import { PublicHeader } from "@/components/shell/PublicHeader";
import { ButtonLink } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ALEXANDRIA_AREAS } from "@/lib/leads/areas";
import { SHOP_TYPES, VEHICLE_TYPES } from "@/lib/leads/leads";
import { Logo } from "@/components/brand/Logo";
import { LeadForm, type LeadFormText } from "./LeadForm";

type Props = { locale: Locale; t: Messages };

const container = "mx-auto w-full max-w-(--container-max) px-4 md:px-8";

/** A section heading: small eyebrow, the title, an optional intro. */
function Heading({ id, eyebrow, title, intro, center = false }: { id: string; eyebrow?: string; title: string; intro?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto flex max-w-2xl flex-col items-center gap-3 text-center" : "flex max-w-2xl flex-col gap-3"}>
      {eyebrow && <p className="eyebrow text-brand-ink">{eyebrow}</p>}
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
        { href: "#categories-title", label: t.landing.market.categoriesTitle },
        { href: "#how", label: t.landing.buyers.title },
        { href: "#shops", label: t.landing.nav.shops },
        { href: "#riders", label: t.landing.nav.riders },
        { href: "#faq", label: t.landing.nav.faq },
      ]}
    />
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
          <Link href="/" className="w-fit rounded-md">
            <Logo className="h-14" />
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
