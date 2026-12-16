"use client";

import { FileDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, Input, RadioGroup, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { EXPORT_DATASETS, EXPORT_FORMATS, FORMAT_LABEL, requestExport, type ExportDataset, type ExportFormat } from "@/lib/shop/exports";

/** Starts an export: what, which file type, and for orders an optional date range. */
export function ExportForm({ orgId, t }: { orgId: string; t: Messages }) {
  const x = t.shopExports;
  const router = useRouter();
  const toast = useToast();
  const [dataset, setDataset] = useState<ExportDataset>("orders");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const format = EXPORT_FORMATS.find((f) => f === data.get("format")) ?? "xlsx";
    const from = String(data.get("from") ?? "") || undefined;
    const to = String(data.get("to") ?? "") || undefined;
    setBusy(true);
    setError(null);
    try {
      await requestExport(orgId, dataset === "orders" ? { dataset, format, from, to } : { dataset, format });
      toast({ tone: "success", title: x.started });
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-5" aria-label={x.newTitle} data-testid="export-form">
      {/* What goes into the file, said before it is made: the one thing an owner needs to choose well. */}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">{x.dataset}</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {EXPORT_DATASETS.map((value) => (
            <label
              key={value}
              className="flex cursor-pointer flex-col gap-1 rounded-lg border border-border p-3 transition-colors hover:border-border-strong has-[:checked]:border-brand has-[:checked]:bg-brand-subtle has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-focus"
            >
              <span className="flex items-center gap-2 font-medium">
                <input type="radio" name="dataset" value={value} checked={dataset === value} onChange={() => setDataset(value)} className="size-4 accent-brand" />
                {x.datasets[value]}
              </span>
              <span className="text-xs leading-5 text-fg-muted">{x.contents[value]}</span>
            </label>
          ))}
        </div>
        <p className="text-xs text-fg-muted">{x.privacy}</p>
      </fieldset>
      <div className="flex flex-col gap-1">
        <RadioGroup name="format" legend={x.format} options={EXPORT_FORMATS.map((value: ExportFormat) => ({ value, label: FORMAT_LABEL[value] }))} defaultValue="xlsx" />
        <p className="text-xs text-fg-muted">{x.formatHint}</p>
      </div>
      {dataset === "orders" && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input name="from" type="date" label={x.from} />
            <Input name="to" type="date" label={x.to} />
          </div>
          <p className="text-xs text-fg-muted">{x.rangeHint}</p>
        </div>
      )}
      {error && <Alert tone="danger" title={error} />}
      <Button type="submit" loading={busy} icon={<FileDown aria-hidden="true" className="size-4" />} className="self-start">
        {x.submit}
      </Button>
    </form>
  );
}
