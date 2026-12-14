"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useId, useState, type ChangeEvent, type FormEvent } from "react";
import { Alert, Button, Input, RadioGroup, Select } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { createSource, csvHeaders, guessMapping, MAPPING_FIELDS, REQUIRED_FIELDS, type Mapping, type MappingField } from "@/lib/shop/imports";
import { CONDITIONS, type Branch, type OfferCondition } from "@/lib/shop/schemas";

const GOOGLE_SHEET = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{20,128}/;
const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/**
 * A new import source (F8): where the stock comes from, and which column holds
 * each field ("map columns once"). For CSV files the headers can be read from
 * the file here; Excel headers are typed (reading XLSX in the browser would
 * need a new library). The API checks everything again.
 */
export function ImportSourceForm({ locale, t, orgId, branches }: { locale: Locale; t: Messages; orgId: string; branches: Branch[] }) {
  const f = t.imports.form;
  const router = useRouter();
  const listId = useId();
  const [kind, setKind] = useState<"upload" | "google_sheet">("upload");
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Partial<Record<MappingField, string>>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    // Only the start of the file is needed for the header row.
    const found = csvHeaders(await file.slice(0, 64 * 1024).text());
    setHeaders(found);
    setMapping((current) => ({ ...guessMapping(found), ...Object.fromEntries(Object.entries(current).filter(([, v]) => v)) }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const columns = Object.fromEntries(MAPPING_FIELDS.map((field) => [field, (mapping[field] ?? "").trim() || null])) as Record<MappingField, string | null>;
    const found: Record<string, string> = {};
    const name = text(data, "name");
    const branchId = text(data, "branchId");
    const sheetUrl = kind === "google_sheet" ? text(data, "sheetUrl") : null;
    if (name.length < 2) found.name = f.errors.name;
    if (!branches.some((b) => b.id === branchId)) found.branchId = f.errors.branch;
    if (kind === "google_sheet" && !GOOGLE_SHEET.test(sheetUrl ?? "")) found.sheetUrl = f.errors.sheetUrl;
    // Column errors are keyed `column.<field>`: "name" is also the source's own name field.
    for (const field of REQUIRED_FIELDS) if (!columns[field]) found[`column.${field}`] = f.errors.required;
    const used = MAPPING_FIELDS.filter((field) => columns[field]);
    for (const field of used) {
      if (used.some((other) => other !== field && columns[other]?.toLowerCase() === columns[field]?.toLowerCase())) found[`column.${field}`] = f.errors.duplicate;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage(f.errors.summary);
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const source = await createSource(orgId, {
        name,
        kind,
        branchId,
        sheetUrl,
        mapping: columns as Mapping,
        defaultCondition: (CONDITIONS.find((c) => c === text(data, "defaultCondition")) ?? "new") as OfferCondition,
      });
      router.push(`/shop/${orgId}/imports/${source.id}`);
    } catch (cause) {
      setBusy(false);
      setMessage((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    }
  }

  const branchOptions = branches.filter((b) => b.isActive).map((b) => ({ value: b.id, label: `${b.name} · ${b.area}` }));

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex max-w-2xl flex-col gap-4" aria-label={t.imports.newTitle}>
      {message && <Alert tone="danger" title={message} />}
      <Input name="name" label={f.name} hint={f.nameHint} maxLength={80} required error={errors.name} />
      <fieldset className="flex flex-col gap-2">
        <legend className="font-medium">{f.kind}</legend>
        {(["upload", "google_sheet"] as const).map((value) => (
          <label key={value} className="flex min-h-11 items-center gap-2">
            <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} />
            {t.imports.kinds[value]}
          </label>
        ))}
      </fieldset>
      {kind === "google_sheet" && <Input name="sheetUrl" label={f.sheetUrl} hint={f.sheetUrlHint} dir="ltr" type="url" required error={errors.sheetUrl} />}
      <Select
        name="branchId"
        label={f.branch}
        options={branchOptions}
        defaultValue={branchOptions.length === 1 ? branchOptions[0].value : ""}
        placeholder={branchOptions.length === 1 ? undefined : f.branch}
        required
        error={errors.branchId}
      />
      <RadioGroup name="defaultCondition" legend={f.defaultCondition} options={CONDITIONS.map((c) => ({ value: c, label: t.condition[c] }))} defaultValue="new" />

      <fieldset className="flex flex-col gap-3">
        <legend className="text-lg font-bold">{f.mappingTitle}</legend>
        <p className="text-sm text-fg-muted">{f.mappingIntro}</p>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {f.readHeaders}
          <input type="file" accept=".csv,text/csv" onChange={(event) => void onCsv(event)} className="text-sm" />
        </label>
        {headers.length > 0 && <p className="text-sm text-fg-muted">{fillTemplate(f.headersFound, { count: formatNumber(headers.length, locale) })}</p>}
        <datalist id={listId}>
          {headers.map((h) => (
            <option key={h} value={h} />
          ))}
        </datalist>
        <div className="grid gap-3 sm:grid-cols-2">
          {MAPPING_FIELDS.map((field) => (
            <Input
              key={field}
              label={f.fields[field]}
              placeholder={REQUIRED_FIELDS.includes(field) ? undefined : f.notUsed}
              list={listId}
              value={mapping[field] ?? ""}
              onChange={(event) => setMapping((current) => ({ ...current, [field]: event.target.value }))}
              maxLength={80}
              required={REQUIRED_FIELDS.includes(field)}
              error={errors[`column.${field}`]}
              data-testid={`map-${field}`}
            />
          ))}
        </div>
      </fieldset>
      <Button type="submit" loading={busy} loadingLabel={f.creating} className="self-start">
        {f.create}
      </Button>
    </form>
  );
}
