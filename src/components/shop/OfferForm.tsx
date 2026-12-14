"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Alert, Button, Input, Select } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { createOffer, findParts, updateOffer } from "@/lib/shop/api";
import { CONDITIONS, piastresToPounds, poundsToPiastres, type Branch, type OfferCondition, type OfferInput, type ShopOffer } from "@/lib/shop/schemas";

type Part = { id: string; nameEn: string; nameAr: string };
type Field = "title" | "branchId" | "price" | "quantity" | "warranty";

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};
const wholeNumber = (value: string, max: number) => (/^\d{1,7}$/.test(value) && Number(value) <= max ? Number(value) : null);

/** Searches the catalog as the shop types (after a short pause), for matching the offer to a part. */
function PartPicker({ locale, t, chosen, onChoose }: { locale: Locale; t: Messages; chosen: Part | null; onChoose: (part: Part | null) => void }) {
  const f = t.shop.form;
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Part[] | null>(null);
  const name = (part: Part) => (locale === "ar" ? part.nameAr : part.nameEn);

  useEffect(() => {
    if (query.trim().length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      findParts(query.trim(), controller.signal)
        .then((parts) => setResults(parts.slice(0, 8)))
        .catch(() => setResults([]));
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="font-medium">{f.part}</legend>
      <p className="text-sm text-fg-muted">{f.partHint}</p>
      {chosen ? (
        <p className="flex flex-wrap items-center gap-2" data-testid="chosen-part">
          <span>{fillTemplate(f.partChosen, { name: name(chosen) })}</span>
          <Button variant="ghost" size="sm" onClick={() => onChoose(null)}>
            {f.partClear}
          </Button>
        </p>
      ) : (
        <>
          <label htmlFor={inputId} className="sr-only">
            {f.partSearch}
          </label>
          <input
            id={inputId}
            type="search"
            value={query}
            placeholder={f.partSearch}
            onChange={(event) => {
              setQuery(event.target.value);
              if (event.target.value.trim().length < 2) setResults(null);
            }}
            className="min-h-11 rounded-md border border-border bg-surface px-3"
          />
          {results && results.length === 0 && <p className="text-sm text-fg-muted">{f.partNone}</p>}
          {results && results.length > 0 && (
            <ul className="flex flex-col gap-1" aria-label={f.partSearch}>
              {results.map((part) => (
                <li key={part.id}>
                  <Button variant="secondary" size="sm" onClick={() => onChoose(part)}>
                    {name(part)}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </fieldset>
  );
}

/**
 * Creates an offer, or edits one (F8). The price is typed in pounds and sent
 * as whole piastres; the API checks every field and decides whether the offer
 * is shown to buyers.
 */
export function OfferForm({
  locale,
  t,
  orgId,
  branches,
  offer,
}: {
  locale: Locale;
  t: Messages;
  orgId: string;
  branches: Branch[];
  offer?: ShopOffer;
}) {
  const f = t.shop.form;
  const router = useRouter();
  const [part, setPart] = useState<Part | null>(offer?.part ?? null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const pricePiastres = poundsToPiastres(text(data, "price"));
    const quantity = wholeNumber(text(data, "quantity"), 100_000);
    const warrantyDays = wholeNumber(text(data, "warrantyDays") || "0", 1095);
    const input: OfferInput = {
      branchId: text(data, "branchId"),
      partId: part?.id ?? null,
      title: text(data, "title"),
      partNumber: text(data, "partNumber") || null,
      sku: text(data, "sku") || null,
      condition: (CONDITIONS.find((c) => c === text(data, "condition")) ?? "new") as OfferCondition,
      pricePiastres: pricePiastres ?? 0,
      quantity: quantity ?? 0,
      warrantyDays: warrantyDays ?? 0,
      notes: text(data, "notes") || null,
    };
    const found: Partial<Record<Field, string>> = {};
    if (input.title.length < 2) found.title = f.errors.title;
    if (!branches.some((b) => b.id === input.branchId)) found.branchId = f.errors.branch;
    if (pricePiastres === null || pricePiastres < 100) found.price = f.errors.price;
    if (quantity === null) found.quantity = f.errors.quantity;
    if (warrantyDays === null) found.warranty = f.errors.warranty;
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage({ tone: "danger", text: f.errors.summary });
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      if (offer) {
        await updateOffer(orgId, offer.id, input);
        setMessage({ tone: "success", text: f.saved });
        router.refresh();
      } else {
        const created = await createOffer(orgId, input);
        router.push(`/shop/${orgId}/offers/${created.id}`);
      }
    } catch (cause) {
      setMessage({ tone: "danger", text: (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown });
    } finally {
      setBusy(false);
    }
  }

  const branchOptions = branches.filter((b) => b.isActive || b.id === offer?.branch.id).map((b) => ({ value: b.id, label: `${b.name} · ${b.area}` }));

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex max-w-2xl flex-col gap-4" aria-label={offer ? f.editTitle : f.newTitle}>
      {message && <Alert tone={message.tone} title={message.text} />}
      <Input name="title" label={f.title} hint={f.titleHint} defaultValue={offer?.title} maxLength={160} required error={errors.title} />
      <Select
        name="branchId"
        label={f.branch}
        options={branchOptions}
        defaultValue={offer?.branch.id ?? (branchOptions.length === 1 ? branchOptions[0].value : "")}
        placeholder={branchOptions.length === 1 ? undefined : f.branch}
        required
        error={errors.branchId}
      />
      <PartPicker locale={locale} t={t} chosen={part} onChoose={setPart} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input name="partNumber" label={f.partNumber} defaultValue={offer?.partNumber ?? ""} maxLength={64} dir="ltr" />
        <Input name="sku" label={f.sku} defaultValue={offer?.sku ?? ""} maxLength={64} dir="ltr" />
      </div>
      <Select
        name="condition"
        label={f.condition}
        options={CONDITIONS.map((c) => ({ value: c, label: t.condition[c] }))}
        defaultValue={offer?.condition ?? "new"}
        required
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          name="price"
          label={f.price}
          hint={f.priceHint}
          inputMode="decimal"
          dir="ltr"
          defaultValue={offer ? piastresToPounds(offer.pricePiastres) : ""}
          required
          error={errors.price}
        />
        <Input name="quantity" label={f.quantity} inputMode="numeric" dir="ltr" defaultValue={offer ? String(offer.quantity) : "1"} required error={errors.quantity} />
        <Input name="warrantyDays" label={f.warranty} inputMode="numeric" dir="ltr" defaultValue={offer ? String(offer.warrantyDays) : "0"} error={errors.warranty} />
      </div>
      <Input name="notes" label={f.notes} defaultValue={offer?.notes ?? ""} maxLength={1000} />
      <Button type="submit" loading={busy} loadingLabel={f.saving} className="self-start">
        {offer ? f.save : f.create}
      </Button>
    </form>
  );
}
