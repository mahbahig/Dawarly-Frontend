import { ArrowLeft, ArrowRight, Bike, CarFront, Check, MapPin, Search, Store, Ticket } from "lucide-react";
import Link from "next/link";
import { categoryIcon } from "@/components/catalog/categoryIcons";
import { getCategories } from "@/lib/catalog/server";
import { searchHref } from "@/lib/catalog/search-params";
import { SEARCH_SUGGESTIONS } from "@/lib/catalog/suggestions";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { nameIn } from "@/lib/vehicles/names";
import { getMakes } from "@/lib/vehicles/server";

type Props = { locale: Locale; t: Messages };

const container = "mx-auto w-full max-w-(--container-max) px-4 md:px-8";

/**
 * The pickup ticket: what an order looks like once the shop has it ready,
 * drawn like the carbon-copy receipt books parts counters write in. The
 * page's one bold element; its progress fills and the shop's stamp lands
 * once on load (still under reduced motion). An example, and says so.
 */
/** The example ticket's numbers (not words, so not in the messages). */
const EXAMPLE_QUANTITIES = [1, 2];
const EXAMPLE_CODE = "482 913";

function PickupTicket({ locale, t }: Props) {
  const k = t.landing.market.ticket;
  return (
    <figure aria-labelledby="ticket-label" className="mx-auto w-full max-w-md lg:me-0">
      <div className="pickup-ticket relative overflow-hidden rounded-xl border border-border bg-surface shadow-(--elevation-md) lg:-rotate-1">
        <div className="flex items-center justify-between gap-3 bg-brand px-5 py-3 text-brand-fg">
          <p className="flex items-center gap-2 font-display font-bold">
            <Ticket aria-hidden="true" className="size-5" />
            {k.title}
          </p>
          <p className="font-display text-sm tabular-nums opacity-90">{k.ref}</p>
        </div>
        <div className="flex flex-col gap-5 px-5 pt-5 pb-6">
          <div>
            <p className="font-display text-lg font-semibold">{k.shop}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-fg-muted">
              <MapPin aria-hidden="true" className="size-4 shrink-0" />
              {k.area}
            </p>
          </div>
          <ul className="flex flex-col gap-2 border-y border-dashed border-border-strong py-3 text-sm">
            {k.lines.map((line, i) => (
              <li key={line.name} className="flex items-baseline gap-3">
                <span className="min-w-0 flex-1">{line.name}</span>
                <span className="text-fg-muted tabular-nums" dir="ltr">
                  ×{formatNumber(EXAMPLE_QUANTITIES[i] ?? 1, locale)}
                </span>
                <span className="w-20 text-end font-display font-semibold tabular-nums">{line.price}</span>
              </li>
            ))}
          </ul>
          <ol className="grid grid-cols-3 gap-2" aria-label={k.steps.join("، ")}>
            {k.steps.map((step, i) => {
              const current = i === k.steps.length - 1;
              return (
                <li key={step} className="flex flex-col gap-2">
                  <span aria-hidden="true" className="ticket-bar h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <span className="ticket-fill block h-full rounded-full bg-brand" style={{ animationDelay: `${300 + i * 350}ms` }} />
                  </span>
                  <span className={current ? "flex items-center gap-1 text-xs font-semibold text-brand-ink" : "flex items-center gap-1 text-xs text-fg-muted"}>
                    {!current && <Check aria-hidden="true" className="size-3.5" />}
                    {step}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        {/* The tear line, with the two notches a perforated stub has. */}
        <div aria-hidden="true" className="ticket-tear relative border-t-2 border-dashed border-border-strong" />
        <div className="flex items-end justify-between gap-4 bg-brand-subtle px-5 pt-4 pb-5">
          <div>
            <p className="text-xs font-medium text-fg-muted">{k.codeLabel}</p>
            <p className="font-display text-4xl font-bold tracking-wider text-brand-ink tabular-nums" dir="ltr">
              {EXAMPLE_CODE}
            </p>
          </div>
          <div className="text-end">
            <p className="text-xs font-medium text-fg-muted">{k.pay}</p>
            <p className="font-display text-xl font-bold tabular-nums">{k.total}</p>
          </div>
        </div>
        <span aria-hidden="true" className="ticket-stamp pointer-events-none absolute end-5 top-20 rounded-md border-[3px] border-brand px-2.5 py-1 font-display text-sm font-black text-brand-ink">
          {k.steps[k.steps.length - 1]}
        </span>
      </div>
      <figcaption id="ticket-label" className="mt-4 text-center text-sm text-fg-muted">
        {k.label}
      </figcaption>
    </figure>
  );
}

/**
 * The hero: what Dawarly is now (order online, collect at the shop), one
 * large search, and beside it the pickup ticket.
 */
export function MarketHero({ locale, t }: Props) {
  const m = t.landing.market;
  const home = t.landing.home;
  return (
    <section aria-labelledby="hero-title" className="overflow-hidden border-b border-border">
      <div className={`${container} grid grid-cols-1 items-center gap-12 py-10 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16`}>
        <div className="flex flex-col gap-6">
          <p className="inline-flex w-fit items-center gap-2 text-sm font-medium text-fg-muted">
            <MapPin aria-hidden="true" className="size-4 text-brand-ink" />
            {m.eyebrow}
          </p>
          <h1 id="hero-title" className="max-w-[16ch] text-4xl font-bold md:text-5xl">
            {m.title}
          </h1>
          <p className="max-w-[54ch] text-lg text-fg-muted">{m.subtitle}</p>
          <form action="/search" method="get" role="search" className="flex w-full max-w-xl items-center gap-1.5 rounded-lg border-2 border-fg bg-surface p-1.5 focus-within:ring-3 focus-within:ring-brand">
            <label htmlFor="hero-q" className="sr-only">
              {home.searchLabel}
            </label>
            <Search aria-hidden="true" className="ms-2 size-5 shrink-0 text-fg-subtle" />
            <input
              id="hero-q"
              name="q"
              type="search"
              required
              maxLength={100}
              placeholder={home.searchPlaceholder}
              className="h-12 min-w-0 flex-1 bg-transparent px-2 text-lg text-fg placeholder:text-fg-subtle focus-visible:outline-none"
            />
            <button type="submit" className="h-12 shrink-0 rounded-md bg-brand px-6 font-display text-base font-bold text-brand-fg transition-colors hover:bg-brand-hover active:bg-brand-active">
              {home.searchSubmit}
            </button>
          </form>
          <div className="flex flex-col gap-2.5">
            <p className="text-sm text-fg-muted">{m.popular}</p>
            <ul className="flex flex-wrap gap-2">
              {SEARCH_SUGGESTIONS[locale].slice(0, 7).map((q) => (
                <li key={q}>
                  <Link href={searchHref({ q, page: 1 })} className="inline-flex min-h-9 items-center rounded-full border border-border-strong bg-surface px-3.5 text-sm text-fg transition-colors hover:border-fg">
                    {q}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <a href="#shops" className="inline-flex min-h-10 w-fit items-center gap-1.5 text-sm font-medium text-brand-ink underline-offset-4 hover:underline">
            <Store aria-hidden="true" className="size-4" />
            {home.shopsCta}
          </a>
        </div>
        <PickupTicket locale={locale} t={t} />
      </div>
    </section>
  );
}

/** Top-level categories from the catalog (live data): each opens a search in that category. */
export async function CategoryGrid({ locale, t }: Props) {
  const m = t.landing.market;
  const categories = await getCategories().catch(() => []);
  if (categories.length === 0) return null;
  const Arrow = locale === "ar" ? ArrowLeft : ArrowRight;
  return (
    <section aria-labelledby="categories-title" className="py-14 md:py-20">
      <div className={`${container} flex flex-col gap-8`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h2 id="categories-title" className="text-3xl font-bold">
              {m.categoriesTitle}
            </h2>
            <p className="text-fg-muted">{m.categoriesIntro}</p>
          </div>
          <Link href="/search" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand-ink underline-offset-4 hover:underline">
            {m.allParts}
            <Arrow aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const Icon = categoryIcon(category.slug);
            const examples = category.children.slice(0, 3).map((child) => nameIn(locale, child));
            return (
              <li key={category.id}>
                <Link href={searchHref({ q: "", categoryId: category.id, page: 1 })} className="group flex h-full items-start gap-4 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-fg-subtle">
                  <span aria-hidden="true" className="inline-flex size-11 shrink-0 items-center justify-center rounded-md bg-surface-muted text-fg transition-colors group-hover:bg-brand group-hover:text-brand-fg">
                    <Icon className="size-5" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-display font-semibold text-fg">{nameIn(locale, category)}</span>
                    {examples.length > 0 && <span className="text-sm text-fg-muted">{examples.join(locale === "ar" ? "، " : ", ")}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** The makes in the vehicle tree (live data), cars and motorcycles; saving a vehicle filters every search. */
export async function MakesStrip({ locale, t }: Props) {
  const m = t.landing.market;
  const [cars, motorcycles] = await Promise.all([getMakes("car").catch(() => []), getMakes("motorcycle").catch(() => [])]);
  if (cars.length === 0 && motorcycles.length === 0) return null;
  const groups = [
    { label: m.cars, Icon: CarFront, makes: cars },
    { label: m.motorcycles, Icon: Bike, makes: motorcycles },
  ].filter((group) => group.makes.length > 0);
  return (
    <section aria-labelledby="makes-title" className="border-y border-border bg-surface py-14 md:py-16">
      <div className={`${container} grid grid-cols-1 gap-8 lg:grid-cols-[1fr_2fr] lg:items-center`}>
        <div className="flex flex-col items-start gap-3">
          <h2 id="makes-title" className="text-3xl font-bold">
            {m.makesTitle}
          </h2>
          <p className="text-fg-muted">{m.makesIntro}</p>
          <Link href="/garage" className="mt-2 inline-flex min-h-11 items-center rounded-md bg-brand px-5 font-display font-semibold text-brand-fg transition-colors hover:bg-brand-hover">
            {m.addVehicle}
          </Link>
        </div>
        <div className="flex flex-col gap-6">
          {groups.map(({ label, Icon, makes }) => (
            <div key={label} className="flex flex-col gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-fg-muted">
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </h3>
              <ul className="flex flex-wrap gap-2">
                {makes.map((make) => (
                  <li key={make.id} className="inline-flex min-h-10 items-center rounded-md border border-border bg-bg px-3.5 font-display text-sm font-medium text-fg">
                    {nameIn(locale, make)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
