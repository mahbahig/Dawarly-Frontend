"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useState } from "react";
import { Alert, Button } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { updateOffer } from "@/lib/shop/api";
import type { ShopOffer } from "@/lib/shop/schemas";

/** One-click changes: out of stock (quantity 0), archive, restore. Offers are never deleted. */
export function OfferActions({ t, orgId, offer }: { t: Messages; orgId: string; offer: ShopOffer }) {
  const f = t.shop.form;
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, patch: Parameters<typeof updateOffer>[2]) {
    setBusy(key);
    setError(null);
    try {
      await updateOffer(orgId, offer.id, patch);
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {error && <Alert tone="danger" title={error} />}
      <div className="flex flex-wrap gap-2">
        {offer.status === "active" && offer.quantity > 0 && (
          <Button variant="secondary" size="sm" loading={busy === "stock"} disabled={busy !== null} onClick={() => void run("stock", { quantity: 0 })}>
            {f.outOfStock}
          </Button>
        )}
        {offer.status === "active" ? (
          <Button variant="ghost" size="sm" loading={busy === "archive"} disabled={busy !== null} onClick={() => void run("archive", { status: "archived" })}>
            {f.archive}
          </Button>
        ) : (
          <Button variant="secondary" size="sm" loading={busy === "restore"} disabled={busy !== null} onClick={() => void run("restore", { status: "active" })}>
            {f.restore}
          </Button>
        )}
      </div>
    </div>
  );
}
