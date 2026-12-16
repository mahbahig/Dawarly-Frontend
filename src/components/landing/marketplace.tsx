import { ArrowLeft, ArrowRight, Bike, CarFront, MapPin, Search, Store, Truck } from "lucide-react";
import Link from "next/link";
import { categoryIcon } from "@/components/catalog/categoryIcons";
import { getCategories } from "@/lib/catalog/server";
import { searchHref } from "@/lib/catalog/search-params";
import { SEARCH_SUGGESTIONS } from "@/lib/catalog/suggestions";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { nameIn } from "@/lib/vehicles/names";
import { getMakes } from "@/lib/vehicles/server";
import { BrakeDiagram } from "./BrakeDiagram";

type Props = { locale: Locale; t: Messages };

const container = "mx-auto w-full max-w-(--container-max) px-4 md:px-8";

/**
 * The hero: where we are, what Dawarly does, one large search; beside it the
 * exploded brake (the page's one bold element), whose legend searches each part.
 */
export function MarketHero({ locale, t }: Props) {
  const m = t.landing.market;
  const home = t.landing.home;
  const d = m.diagram;
  return (
    <section aria-labelledby="hero-title" className="border-b border-border">
      <div className={`${container} grid grid-cols-1 items-center gap-10 py-10 md:py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-14`}>
        <div className="flex flex-col gap-6">
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-shell py-1 ps-2.5 pe-3.5 text-sm font-medium text-shell-fg">
            <MapPin aria-hidden="true" className="size-4 text-accent-bright" />
            {m.eyebrow}
          </p>
          <h1 id="hero-title" className="max-w-[17ch] text-4xl font-bold md:text-5xl">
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
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <a href="#shops" className="inline-flex min-h-10 items-center gap-1.5 font-medium text-brand-ink underline-offset-4 hover:underline">
              <Store aria-hidden="true" className="size-4" />
              {home.shopsCta}
            </a>
            <a href="#riders" className="inline-flex min-h-10 items-center gap-1.5 font-medium text-brand-ink underline-offset-4 hover:underline">
              <Truck aria-hidden="true" className="size-4" />
              {home.ridersCta}
            </a>
          </div>
        </div>

        <figure className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-4 md:p-6" aria-labelledby="diagram-title">
          <BrakeDiagram title={d.title} className="h-auto w-full" />
          <figcaption className="flex flex-col gap-3 border-t border-border pt-4">
            <div>
              <p id="diagram-title" className="font-display font-semibold">
                {d.title}
              </p>
              <p className="text-sm text-fg-muted">{d.caption}</p>
            </div>
            <ol className="grid grid-cols-2 gap-x-4 gap-y-1">
              {d.parts.map((part, i) => (
                <li key={part.q}>
                  <Link href={searchHref({ q: part.q, page: 1 })} className="group flex min-h-11 items-center gap-2.5 rounded-md px-1 text-sm font-medium hover:bg-surface-muted">
                    <span aria-hidden="true" className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xs font-bold text-brand-fg">
                      {i + 1}
                    </span>
                    <span className="underline-offset-4 group-hover:underline">{part.name}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </figcaption>
        </figure>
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
