import { BadgeCheck, BellRing, Boxes, CheckCircle2, FileSpreadsheet, HandCoins, KeyRound, LogIn, PackageCheck, Store, Users, Wrench } from "lucide-react";
import Link from "next/link";
import { PublicHeader } from "@/components/shell/PublicHeader";
import { StoreFooter } from "@/components/shell/StoreFooter";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { ALEXANDRIA_AREAS } from "@/lib/leads/areas";
import { SHOP_TYPES, VEHICLE_TYPES } from "@/lib/leads/leads";
import { LeadForm, type LeadFormText } from "./LeadForm";

type Props = { locale: Locale; t: Messages };

const container = "mx-auto w-full max-w-(--container-max) px-4 md:px-8";

function Heading({ id, title, intro, tone = "page" }: { id: string; title: string; intro?: string; tone?: "page" | "asphalt" }) {
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <h2 id={id} className="text-3xl font-bold">
        {title}
      </h2>
      {intro && <p className={tone === "asphalt" ? "text-lg text-shell-muted" : "text-lg text-fg-muted"}>{intro}</p>}
    </div>
  );
}

export function SiteHeader({ locale, t }: Props) {
  return (
    <PublicHeader
      locale={locale}
      t={t}
      links={[
        { href: "#how", label: t.landing.nav.buyers },
        { href: "#shops", label: t.landing.nav.shops },
        { href: "#faq", label: t.landing.nav.faq },
      ]}
    />
  );
}

/** The three rules buyers can rely on, as one quiet strip under the hero. */
export function Pillars({ t }: Props) {
  const icons = [PackageCheck, HandCoins, BadgeCheck];
  return (
    <section aria-label={t.landing.home.benefits.eyebrow} className="border-b border-border bg-surface">
      <ul className={`${container} grid grid-cols-1 divide-border py-2 md:grid-cols-3 md:divide-x rtl:md:divide-x-reverse`}>
        {t.landing.home.pillars.map((pillar, i) => {
          const Icon = icons[i];
          return (
            <li key={pillar.title} className="flex gap-4 border-border py-6 not-last:border-b md:px-6 md:not-last:border-b-0 md:first:ps-0">
              <Icon aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-fg" />
              <div>
                <h3 className="font-display font-semibold">{pillar.title}</h3>
                <p className="mt-1 text-sm text-fg-muted">{pillar.body}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * How it works, as a route on the graphite band: a dashed line through the
 * four real steps, numbered because they are a sequence (search, order, the
 * shop prepares, collect). Vertical on phones, along the reading direction from md.
 */
export function Road({ t }: Props) {
  const r = t.landing.market.road;
  const stops = t.landing.home.steps;
  return (
    <section id="how" aria-labelledby="how-title" className="shell-hero py-16 md:py-20">
      <div className={`${container} flex flex-col gap-12`}>
        <Heading id="how-title" title={r.title} intro={r.intro} tone="asphalt" />
        <ol className="relative grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-8">
          {/* The lane line: down the reading start on phones, across on wider screens. */}
          <span aria-hidden="true" className="absolute inset-y-4 start-4.25 w-0 border-s-2 border-dashed border-accent-bright md:inset-x-4 md:top-4.25 md:bottom-auto md:h-0 md:w-auto md:border-s-0 md:border-t-2" />
          {stops.map((stop, i) => (
            <li key={stop.title} className="relative flex gap-4 md:flex-col md:gap-4">
              <span className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand font-display font-bold text-brand-fg ring-4 ring-shell">{i + 1}</span>
              <div>
                <h3 className="font-display text-lg font-semibold">{stop.title}</h3>
                <p className="mt-1 text-sm text-shell-muted">{stop.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** What makes it work for mechanics and owners (several shops, a job reference, the code). */
export function Trust({ t }: Props) {
  const trust = t.landing.home.trust;
  const icons = [Store, Wrench, KeyRound];
  return (
    <section aria-labelledby="trust-title" className="py-16 md:py-20">
      <div className={`${container} flex flex-col gap-10`}>
        <Heading id="trust-title" title={trust.title} />
        <ul className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {trust.items.map((item, i) => {
            const Icon = icons[i];
            return (
              <li key={item.title} className="flex flex-col gap-3 border-t-2 border-fg pt-5">
                <Icon aria-hidden="true" className="size-6 text-fg" />
                <h3 className="font-display text-lg font-semibold">{item.title}</h3>
                <p className="text-fg-muted">{item.body}</p>
              </li>
            );
          })}
        </ul>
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

/** Shops join by invitation (B22): what the dashboard does, and the request form (a shop lead). */
function ShopInvite({ id, locale, t }: Props & { id: string }) {
  const section = t.landing.shops;
  const kind = "shop" as const;
  const areas = ALEXANDRIA_AREAS.map((a) => ({ value: a.value, label: locale === "ar" ? a.ar : a.value }));
  const Icon = Store;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid grid-cols-1 items-start gap-8 rounded-xl border border-border bg-surface p-5 md:p-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
      <div className="flex flex-col gap-5">
        <span aria-hidden="true" className="inline-flex size-12 items-center justify-center rounded-md bg-shell text-accent-bright">
          <Icon className="size-6" />
        </span>
        <div className="flex flex-col gap-2">
          <h3 id={`${id}-title`} className="text-2xl font-bold">
            {section.title}
          </h3>
          <p className="text-fg-muted">{section.intro}</p>
        </div>
        <ul className="flex flex-col gap-3">
          {section.points.map((point, i) => {
            const PointIcon = [BellRing, Boxes, FileSpreadsheet, Users][i] ?? CheckCircle2;
            return (
              <li key={point} className="flex gap-3">
                <PointIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-ink" />
                <span>{point}</span>
              </li>
            );
          })}
        </ul>
        <Link href="/login?next=%2Fshop" className="inline-flex min-h-11 w-fit items-center gap-2 font-medium text-brand-ink underline-offset-4 hover:underline">
          <LogIn aria-hidden="true" className="size-4 flip-rtl" />
          {t.landing.home.shopsSignIn}
        </Link>
      </div>
      <div className="rounded-lg bg-bg p-5 md:p-6">
        <h4 className="mb-5 font-display text-lg font-semibold">{section.formTitle}</h4>
        <LeadForm
          kind={kind}
          locale={locale}
          text={formText(t, section.formTitle)}
          areas={areas}
          shopTypes={SHOP_TYPES.map((v) => ({ value: v, label: t.leads.shopTypes[v] }))}
          vehicleTypes={VEHICLE_TYPES.map((v) => ({ value: v, label: t.leads.vehicleTypes[v] }))}
        />
      </div>
    </section>
  );
}

/** For shops: invitation only (B22), the pilot note, then the dashboard and the request form. */
export function Join(props: Props) {
  const { t } = props;
  return (
    <section aria-labelledby="join-title" className="border-t border-border py-16 md:py-20">
      <div className={`${container} flex flex-col gap-8`}>
        <Heading id="join-title" title={t.landing.market.joinTitle} intro={t.landing.pilot.body} />
        <ShopInvite {...props} id="shops" />
      </div>
    </section>
  );
}

/** Questions and answers; native disclosure, works without JavaScript. */
export function Faq({ t }: Props) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-border bg-surface py-16 md:py-20">
      <div className={`${container} grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.6fr]`}>
        <Heading id="faq-title" title={t.landing.faq.title} />
        <div className="divide-y divide-border border-y border-border">
          {t.landing.faq.items.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden="true" className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border-strong text-lg leading-none transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-[64ch] text-fg-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter({ t }: Pick<Props, "t">) {
  return <StoreFooter t={t} />;
}
