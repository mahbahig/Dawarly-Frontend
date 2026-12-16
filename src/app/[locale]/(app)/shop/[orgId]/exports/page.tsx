import { FileSpreadsheet } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ExportFileAction } from "@/components/shop/ExportFileAction";
import { ExportForm } from "@/components/shop/ExportForm";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Badge, EmptyState, PageHeader, Section, Skeleton, type BadgeTone } from "@/components/ui";
import { fillTemplate, formatDateTime, formatDay, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { downloadable, FORMAT_LABEL, inProgress, type ShopExport } from "@/lib/shop/exports";
import { can, getExports } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).shopExports.title } : {};
}

/** A shop's data exports (F10, Backend B14): owners only (exports.run). */
export default async function ShopExportsPage({ params }: PageProps<"/[locale]/shop/[orgId]/exports">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Exports locale={locale} t={t} params={params} />
    </Suspense>
  );
}

const TONE: Record<ShopExport["status"], BadgeTone> = { queued: "neutral", running: "info", done: "success", failed: "danger", expired: "neutral" };

function rangeOf(e: ShopExport, t: Messages, locale: Locale): string | null {
  const x = t.shopExports;
  if (e.dataset !== "orders") return null;
  const from = e.filters.from && formatDay(e.filters.from, locale);
  const to = e.filters.to && formatDay(e.filters.to, locale);
  if (from && to) return fillTemplate(x.range, { from, to });
  if (from) return fillTemplate(x.since, { from });
  if (to) return fillTemplate(x.until, { to });
  return x.allDates;
}

async function Exports({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/exports">["params"] }) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/exports`);
  if (!can(shop, "exports.run")) notFound();
  const items = await getExports(orgId);
  const x = t.shopExports;
  const busy = items.some(inProgress);

  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="exports">
      {busy && <AutoRefresh seconds={5} />}
      <PageHeader eyebrow={shop.name} title={x.title} description={x.intro} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Section title={x.newTitle}>
          <ExportForm orgId={orgId} t={t} />
        </Section>
        <Section title={x.historyTitle} description={x.historyIntro}>
          {busy && <p className="mb-3 text-sm text-fg-muted">{x.autoUpdate}</p>}
          {items.length === 0 ? (
            <EmptyState icon={<FileSpreadsheet className="size-5" />} title={x.empty} variant="inline" />
          ) : (
            <ul className="-my-2 divide-y divide-border" aria-label={x.historyTitle}>
              {items.map((e) => {
                const ready = downloadable(e);
                const status = e.status === "done" && !ready ? "expired" : e.status;
                const details = [
                  rangeOf(e, t, locale),
                  e.rowCount !== null && status === "done" ? fillTemplate(x.rows, { count: formatNumber(e.rowCount, locale) }) : null,
                  formatDateTime(e.createdAt, locale),
                ].filter(Boolean);
                return (
                  <li key={e.id} data-testid="export-item" data-status={status} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {x.datasets[e.dataset]} · {FORMAT_LABEL[e.format]}
                      </p>
                      <p className="text-xs text-fg-muted">{details.join(" · ")}</p>
                      {status === "failed" && <p className="text-xs text-danger-ink">{x.failures[e.error === "too_many_rows" ? "too_many_rows" : "internal"]}</p>}
                      {status === "expired" && <p className="text-xs text-fg-muted">{x.expiredNote}</p>}
                    </div>
                    <Badge tone={TONE[status]} dot>
                      {x.statuses[status]}
                    </Badge>
                    <ExportFileAction orgId={orgId} item={e} ready={ready} t={t} />
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>
    </ShopFrame>
  );
}
