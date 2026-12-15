import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { RunStatusBadge, failureText } from "@/components/shop/RunStatusBadge";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Alert, Card, Spinner } from "@/components/ui";
import { fillTemplate, formatDateTime, formatNumber } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { SyncRun } from "@/lib/shop/imports";
import { getRun, getSource } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).imports.run.title } : {};
}

/** One import run (F8): counts, why it failed, and errors row by row (acceptance criterion). */
export default async function ImportRunPage({ params }: PageProps<"/[locale]/shop/[orgId]/imports/runs/[runId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <Run locale={locale} t={t} params={params} />
    </Suspense>
  );
}

const COUNTS: Array<keyof SyncRun["counts"]> = ["rowsRead", "created", "updated", "unchanged", "zeroed", "matched", "unmatched", "errors"];

async function Run({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/imports/runs/[runId]">["params"] }) {
  const { orgId, runId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/imports/runs/${runId}`);
  const run = await getRun(orgId, runId);
  if (!run) notFound();
  const source = await getSource(orgId, run.sourceId);
  const r = t.imports.run;
  const errors = run.errors ?? [];
  const problems = r.problems;
  const problemText = (problem: string) => (problem in problems ? problems[problem as keyof typeof problems] : problems.other);
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="imports">
      {(run.status === "queued" || run.status === "running") && <AutoRefresh seconds={3} />}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">{r.title}</h1>
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <RunStatusBadge status={run.status} t={t} />
          <span>{formatDateTime(run.createdAt, locale)}</span>
          {source && (
            <Link href={`/shop/${orgId}/imports/${source.id}`} className="text-brand-ink underline">
              {source.name}
            </Link>
          )}
          {run.file?.name && <span className="text-fg-muted">{run.file.name}</span>}
        </p>
      </div>
      {run.failure && <Alert tone="danger" title={failureText(run.failure.code, t)} />}

      <Card>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="run-counts">
          {COUNTS.map((key) => (
            <div key={key} className="flex flex-col">
              <dt className="text-sm text-fg-muted">{r.counts[key]}</dt>
              <dd className="text-kpi font-semibold tabular-nums">{formatNumber(run.counts[key], locale)}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <section aria-labelledby="row-errors" className="flex flex-col gap-2">
        <h2 id="row-errors" className="text-lg font-semibold">
          {r.errorsTitle}
        </h2>
        {errors.length === 0 ? (
          <p className="text-fg-muted">{r.noErrors}</p>
        ) : (
          <>
            {run.counts.errors > errors.length && (
              <p className="text-sm text-fg-muted">{fillTemplate(r.errorsMore, { shown: formatNumber(errors.length, locale), total: formatNumber(run.counts.errors, locale) })}</p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm" data-testid="row-errors">
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="p-2 text-start">
                      {r.line}
                    </th>
                    <th scope="col" className="p-2 text-start">
                      {r.column}
                    </th>
                    <th scope="col" className="p-2 text-start">
                      {r.problem}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {errors.map((error) => (
                    <tr key={`${error.line}-${error.field}`} className="border-b border-border">
                      <td className="p-2 tabular-nums">{formatNumber(error.line, locale)}</td>
                      <td className="p-2">
                        {t.imports.form.fields[error.field]}
                        {source?.mapping[error.field] ? ` (${source.mapping[error.field]})` : ""}
                      </td>
                      <td className="p-2">{problemText(error.problem)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </ShopFrame>
  );
}
