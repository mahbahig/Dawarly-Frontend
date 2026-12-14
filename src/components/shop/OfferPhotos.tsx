"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useId, useState, type ChangeEvent } from "react";
import { Alert, Button } from "@/components/ui";
import { apiBaseUrl } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { addOfferPhoto, removeOfferPhoto } from "@/lib/shop/api";
import type { ShopOffer } from "@/lib/shop/schemas";

/** The API's limit (Backend MAX_PHOTO_BYTES); checked here only to answer sooner. */
const MAX_BYTES = 8 * 1024 * 1024;

/** An offer's photos: add (one at a time) and remove. The API re-encodes and signs them. */
export function OfferPhotos({ locale, t, orgId, offer }: { locale: Locale; t: Messages; orgId: string; offer: ShopOffer }) {
  const p = t.shop.photos;
  const router = useRouter();
  const inputId = useId();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setError(null);
    try {
      await action();
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    } finally {
      setBusy(null);
    }
  }

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError(p.tooLarge);
      return;
    }
    void run("add", () => addOfferPhoto(orgId, offer.id, file));
  }

  return (
    <section aria-labelledby={`${inputId}-title`} className="flex flex-col gap-3">
      <h2 id={`${inputId}-title`} className="text-xl font-bold">
        {p.title}
      </h2>
      <p className="text-sm text-fg-muted">{p.hint}</p>
      {error && <Alert tone="danger" title={error} />}
      {offer.photos.length > 0 && (
        <ul className="flex flex-wrap gap-3" aria-label={p.title}>
          {offer.photos.map((photo, index) => (
            <li key={photo.id} className="flex flex-col items-center gap-1" data-testid="offer-photo">
              {/* Signed, short-lived links to private files: not for the image optimiser's cache. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
              <img
                src={`${apiBaseUrl()}${photo.url}`}
                alt={fillTemplate(p.photoOf, { n: formatNumber(index + 1, locale) })}
                width={112}
                height={112}
                className="size-28 rounded-md border border-border object-cover"
              />
              <Button variant="ghost" size="sm" loading={busy === photo.id} disabled={busy !== null} onClick={() => void run(photo.id, () => removeOfferPhoto(orgId, offer.id, photo.id))}>
                {p.remove}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <label
          htmlFor={inputId}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border bg-surface px-4 font-medium hover:bg-surface-muted"
        >
          {busy === "add" ? p.uploading : p.add}
        </label>
        <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy !== null} onChange={onFile} />
      </div>
    </section>
  );
}
