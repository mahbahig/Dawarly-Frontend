import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ImportActions } from "@/components/shop/ImportActions";
import { RunStatusBadge, failureText } from "@/components/shop/RunStatusBadge";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Badge, Card, Spinner } from "@/components/ui";
import { formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { MAPPING_FIELDS } from "@/lib/shop/imports";
import { can, getRuns, getSource } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).imports.title } : {};
}

/** One import source (F8): its columns, starting an import, and its runs (refreshing while one is in progress). */
export default async function ImportSourcePage({ params }: PageProps<"/[locale]/shop/[orgId]/imports/[sourceId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <Source locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function Source({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/imports/[sourceId]">["params"] }) {
  const { orgId, sourceId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/imports/${sourceId}`);
  const source = await getSource(orgId, sourceId);
  if (!source) notFound();
  const runs = await getRuns(orgId, sourceId);
  const i = t.imports;
  const live = runs.some((run) => run.status === "queued" || run.status === "running");
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="imports">
      {live && <AutoRefresh seconds={3} />}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">{source.name}</h1>
        <p className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
          <span>{i.kinds[source.kind]}</span>
          {!source.isActive && <Badge tone="warning">{i.inactive}</Badge>}
        </p>
        {source.sheetUrl && (
          <a href={source.sheetUrl} dir="ltr" rel="noopener noreferrer" target="_blank" className="self-start break-all text-sm text-brand-ink underline">
            {source.sheetUrl}
          </a>
        )}
      </div>
      {can(shop, "offers.write") && <ImportActions t={t} orgId={orgId} source={source} />}

      <section aria-labelledby="columns" className="flex flex-col gap-2">
        <h2 id="columns" className="text-lg font-semibold">
          {i.form.mappingTitle}
        </h2>
        <dl className="grid max-w-xl grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
          {MAPPING_FIELDS.filter((field) => source.mapping[field]).map((field) => (
            <div key={field} className="contents">
              <dt className="text-fg-muted">{i.form.fields[field]}</dt>
              <dd className="font-medium">{source.mapping[field]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="runs" className="flex flex-col gap-3">
        <h2 id="runs" className="text-lg font-semibold">
          {i.source.runs}
        </h2>
        {runs.length === 0 ? (
          <p className="text-fg-muted">{i.source.noRuns}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {runs.map((run) => (
              <li key={run.id} data-testid="import-run">
                <Card className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex flex-wrap items-center gap-2">
                      <RunStatusBadge status={run.status} t={t} />
                      <span className="text-sm">{formatDateTime(run.createdAt, locale)}</span>
                      <span className="text-sm text-fg-muted">
                        {i.run.trigger[run.trigger]}
                        {run.file?.name ? ` · ${run.file.name}` : ""}
                      </span>
                    </p>
                    <Link href={`/shop/${orgId}/imports/runs/${run.id}`} className="text-sm font-medium text-brand-ink underline">
                      {i.source.view}
                    </Link>
                  </div>
                  {run.status === "succeeded" && (
                    <p className="text-sm">
                      {i.run.counts.created}: {formatNumber(run.counts.created, locale)} · {i.run.counts.updated}: {formatNumber(run.counts.updated, locale)} · {i.run.counts.errors}:{" "}
                      {formatNumber(run.counts.errors, locale)}
                    </p>
                  )}
                  {run.failure && <p className="text-sm text-danger-ink">{failureText(run.failure.code, t)}</p>}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </ShopFrame>
  );
}
