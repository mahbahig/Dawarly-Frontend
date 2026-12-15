import { ArrowLeft, ArrowRight, Bike, CarFront, CircleDot, Cog, Disc3, Droplets, Fan, Filter, MoveVertical, Package, Search, Settings2, Store, Truck, Zap, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { getCategories } from "@/lib/catalog/server";
import { searchHref } from "@/lib/catalog/search-params";
import { SEARCH_SUGGESTIONS } from "@/lib/catalog/suggestions";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { nameIn } from "@/lib/vehicles/names";
import { getMakes } from "@/lib/vehicles/server";

type Props = { locale: Locale; t: Messages };

const container = "mx-auto w-full max-w-(--container-max) px-4 md:px-8";

/** Icons for the seeded top-level categories (Backend seed-catalog); anything else gets a box. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  filters: Filter,
  brakes: Disc3,
  engine: Cog,
  suspension: MoveVertical,
  cooling: Fan,
  electrical: Zap,
  transmission: Settings2,
  "oils-fluids": Droplets,
  body: CarFront,
  tyres: CircleDot,
};

/** The marketplace hero: the brand, one large search, and the searches people make most. */
export function MarketHero({ locale, t }: Props) {
  const m = t.landing.market;
  const home = t.landing.home;
  return (
    <section aria-labelledby="hero-title" className="shell-hero border-b border-border text-shell-fg">
      <div>
        <div className={`${container} relative flex flex-col items-center gap-5 py-12 text-center md:py-16`}>
          <Logo tone="dark" priority className="h-14 md:h-20" />
          <p className="text-sm font-medium text-shell-muted">{m.eyebrow}</p>
          <h1 id="hero-title" className="max-w-3xl text-3xl font-semibold md:text-5xl">
            {m.title}
          </h1>
          <p className="max-w-2xl text-lg text-shell-muted">{m.subtitle}</p>
          <form action="/search" method="get" role="search" className="flex w-full max-w-2xl flex-col gap-2 rounded-lg bg-surface p-1.5 sm:flex-row">
            <label htmlFor="hero-q" className="sr-only">
              {home.searchLabel}
            </label>
            <div className="relative flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-5 text-fg-subtle" />
              <input
                id="hero-q"
                name="q"
                type="search"
                required
                maxLength={100}
                placeholder={home.searchPlaceholder}
                className="h-11 w-full rounded-md bg-transparent ps-11 pe-3 text-base text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-focus"
              />
            </div>
            <button type="submit" className="btn-primary h-11 rounded-md bg-brand px-6 font-medium text-brand-fg transition-colors hover:bg-brand-hover">
              {home.searchSubmit}
            </button>
          </form>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            <a href="#shops" className="inline-flex min-h-10 items-center gap-1.5 font-medium text-shell-fg underline-offset-4 hover:underline">
              <Store aria-hidden="true" className="size-4" />
              {home.shopsCta}
            </a>
            <a href="#riders" className="inline-flex min-h-10 items-center gap-1.5 font-medium text-shell-fg underline-offset-4 hover:underline">
              <Truck aria-hidden="true" className="size-4" />
              {home.ridersCta}
            </a>
          </div>
          <div className="flex max-w-3xl flex-col items-center gap-3">
            <p className="text-sm font-medium text-shell-muted">{m.popular}</p>
            <ul className="flex flex-wrap justify-center gap-2">
              {SEARCH_SUGGESTIONS[locale].slice(0, 8).map((q) => (
                <li key={q}>
                  <Link
                    href={searchHref({ q, page: 1 })}
                    className="inline-flex min-h-9 items-center rounded-md border border-shell-divider px-3 text-sm text-shell-fg transition-colors hover:bg-shell-hover"
                  >
                    {q}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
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
            <h2 id="categories-title" className="text-2xl font-semibold md:text-3xl">
              {m.categoriesTitle}
            </h2>
            <p className="text-fg-muted">{m.categoriesIntro}</p>
          </div>
          <Link href="/search" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand-ink underline-offset-4 hover:underline">
            {m.allParts}
            <Arrow aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => {
            const Icon = CATEGORY_ICONS[category.slug] ?? Package;
            const examples = category.children.slice(0, 3).map((child) => nameIn(locale, child));
            return (
              <li key={category.id}>
                <Link
                  href={searchHref({ q: "", categoryId: category.id, page: 1 })}
                  className="group flex h-full flex-col gap-2.5 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-brand"
                >
                  <span aria-hidden="true" className="inline-flex size-10 items-center justify-center rounded-md bg-surface-muted text-fg-muted transition-colors group-hover:text-brand-ink">
                    <Icon className="size-5" />
                  </span>
                  <span className="font-semibold text-fg">{nameIn(locale, category)}</span>
                  {examples.length > 0 && <span className="text-sm text-fg-muted">{examples.join(locale === "ar" ? "، " : ", ")}</span>}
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
      <div className={`${container} grid gap-8 lg:grid-cols-[1fr_2fr] lg:items-center`}>
        <div className="flex flex-col gap-3">
          <h2 id="makes-title" className="text-2xl font-semibold md:text-3xl">
            {m.makesTitle}
          </h2>
          <p className="text-fg-muted">{m.makesIntro}</p>
          <Link href="/garage" className="btn-primary inline-flex min-h-11 w-fit items-center rounded-md bg-brand px-5 font-medium text-brand-fg transition-colors hover:bg-brand-hover">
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
                  <li key={make.id} className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 text-sm font-medium text-fg">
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
