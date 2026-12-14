import { CameraOff, EyeOff, FileSpreadsheet, PackageX, Plus, ShoppingBag, Tags, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Alert, ButtonLink, DashboardHero, HeroStat, Section, SectionTitle, Skeleton, StatCard } from "@/components/ui";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getShopOverview, type ListCount } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).shop.overview } : {};
}

/** A shop's dashboard home: verification, then real figures from the shop API (each only with the permission to read it). */
export default async function ShopOverviewPage({ params }: PageProps<"/[locale]/shop/[orgId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Overview locale={locale} t={t} params={params} />
    </Suspense>
  );
}

const TONE = { pending: "warning", verified: "success", rejected: "danger", suspended: "danger" } as const;
const shown = (c: ListCount, locale: Locale) => (c.more ? `${formatNumber(c.value, locale)}+` : formatNumber(c.value, locale));

async function Overview({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]">["params"] }) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}`);
  const o = await getShopOverview(shop);
  const d = t.shop.dashboard;
  const n = (value: number) => formatNumber(value, locale);
  const canWrite = shop.permissions.includes("offers.write");

  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="overview" bare>
      <DashboardHero
        eyebrow={`${t.shop.overview} · ${t.auth.roles[shop.role]}`}
        title={<span data-testid="shop-name">{shop.name}</span>}
        description={d.intro}
        actions={
          canWrite ? (
            <ButtonLink href={`/shop/${shop.id}/offers/new`} variant="on-brand" icon={<Plus aria-hidden="true" className="size-4" />}>
              {d.newOffer}
            </ButtonLink>
          ) : undefined
        }
        aside={
          <>
            <HeroStat label={t.shell.context.verification} value={t.auth.verification[shop.verificationStatus]} />
            {o.offers && <HeroStat label={d.activeOffers} value={shown(o.offers.total, locale)} href={`/shop/${shop.id}/offers`} />}
            {o.pendingOrders && <HeroStat label={d.pendingOrders.label} value={shown(o.pendingOrders, locale)} />}
          </>
        }
      />

      {shop.verificationStatus !== "verified" && (
        <Alert tone={TONE[shop.verificationStatus]} title={t.auth.verification[shop.verificationStatus]}>
          {t.shop.verificationHelp[shop.verificationStatus]}
        </Alert>
      )}

      <SectionTitle title={t.controlPlane.attention} />
      <div className="-mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" data-testid="shop-figures">
        {o.offers && (
          <StatCard label={d.activeOffers} value={shown(o.offers.total, locale)} hint={fillTemplate(d.publicOffers, { count: n(o.offers.public) })} icon={<Tags className="size-4" />} />
        )}
        {o.pendingOrders && (
          <StatCard
            label={d.pendingOrders.label}
            value={shown(o.pendingOrders, locale)}
            hint={d.pendingOrders.hint}
            icon={<ShoppingBag className="size-4" />}
            tone={o.pendingOrders.value > 0 ? "warning" : "neutral"}
          />
        )}
        {o.offers && (
          <>
            <StatCard label={d.hiddenOffers.label} value={n(o.offers.hidden)} hint={d.hiddenOffers.hint} icon={<EyeOff className="size-4" />} tone={o.offers.hidden > 0 ? "warning" : "neutral"} />
            <StatCard label={d.outOfStock.label} value={n(o.offers.outOfStock)} hint={d.outOfStock.hint} icon={<PackageX className="size-4" />} tone={o.offers.outOfStock > 0 ? "warning" : "neutral"} />
          </>
        )}
      </div>
      {o.offers?.total.more && <p className="-mt-3 text-sm text-fg-muted">{d.sampleNote}</p>}

      <div className="grid gap-4 lg:grid-cols-3">
        {o.offers && o.offers.needsPhotos > 0 && (
          <StatCard label={d.needsPhotos.label} value={n(o.offers.needsPhotos)} hint={d.needsPhotos.hint} icon={<CameraOff className="size-4" />} tone="warning" />
        )}
        {o.staff !== null && (
          <Section title={d.staff} actions={<Link href={`/shop/${shop.id}/staff`} className="text-sm font-medium text-brand hover:underline">{d.manageStaff}</Link>}>
            <p className="flex items-center gap-2 font-semibold">
              <Users aria-hidden="true" className="size-4 text-fg-muted" />
              {fillTemplate(d.staffCount, { count: n(o.staff) })}
            </p>
          </Section>
        )}
        {o.sources && (
          <Section title={d.imports} actions={<Link href={`/shop/${shop.id}/imports`} className="text-sm font-medium text-brand hover:underline">{d.manageImports}</Link>}>
            <p className="flex items-center gap-2 font-semibold">
              <FileSpreadsheet aria-hidden="true" className="size-4 text-fg-muted" />
              {o.sources.count === 0 ? d.importsNone : fillTemplate(d.importsCount, { count: n(o.sources.count), active: n(o.sources.active) })}
            </p>
            {o.sources.lastRunAt && <p className="mt-1 text-sm text-fg-muted">{fillTemplate(d.lastImport, { date: formatDateTime(o.sources.lastRunAt, locale) })}</p>}
          </Section>
        )}
      </div>

      {o.offers && (
        <div>
          <ButtonLink href={`/shop/${shop.id}/offers`} variant="secondary">
            {d.manageOffers}
          </ButtonLink>
        </div>
      )}
    </ShopFrame>
  );
}
