import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Badge, Card, EmptyState, Spinner } from "@/components/ui";
import { fillTemplate, formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can, getSources } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).imports.title } : {};
}

/** A shop's import sources (F8): uploaded files and Google Sheets. */
export default async function ImportsPage({ params }: PageProps<"/[locale]/shop/[orgId]/imports">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <Sources locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function Sources({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/imports">["params"] }) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/imports`);
  const sources = await getSources(orgId);
  const i = t.imports;
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="imports">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{i.title}</h1>
        {can(shop, "offers.write") && (
          <Link href={`/shop/${orgId}/imports/new`} className="btn-primary inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-medium text-brand-fg hover:bg-brand-hover">
            {i.new}
          </Link>
        )}
      </div>
      <p className="max-w-3xl text-fg-muted">{i.intro}</p>
      {sources.length === 0 ? (
        <EmptyState title={i.empty} />
      ) : (
        <ul className="flex flex-col gap-3" aria-label={i.title}>
          {sources.map((source) => (
            <li key={source.id} data-testid="import-source">
              <Card className="flex flex-col gap-1">
                <Link href={`/shop/${orgId}/imports/${source.id}`} className="font-semibold text-brand-ink hover:underline">
                  {source.name}
                </Link>
                <p className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
                  <span>{i.kinds[source.kind]}</span>
                  <span>·</span>
                  <span>{source.lastRunAt ? fillTemplate(i.lastRun, { date: formatDateTime(source.lastRunAt, locale) }) : i.neverRun}</span>
                  {!source.isActive && <Badge tone="warning">{i.inactive}</Badge>}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </ShopFrame>
  );
}
