"use client";

import { Radar } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/ui";
import { apiBaseUrl, buildUrl } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Locale } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import { acceptOffer, declineOffer, fetchOffers } from "@/lib/rider/api";
import type { RiderOffer } from "@/lib/rider/schemas";
import { OfferTicket } from "./OfferTicket";

const POLL_MS = 4000;
const GONE = new Set(["JOB_TAKEN", "JOB_OFFER_EXPIRED", "NOT_FOUND"]);

/**
 * Offers for an online rider. The server pushes them (server-sent events);
 * the page also asks every few seconds, as the push may not get through
 * every network or proxy. A slow connection still sees the countdown, which
 * runs on the phone's clock against the offer's end time.
 */
export function OfferFeed({ initial, locale, t, errors }: { initial: RiderOffer[]; locale: Locale; t: Messages["riderApp"]; errors: Messages["errors"] }) {
  const router = useRouter();
  const toast = useToast();
  const [offers, setOffers] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setOffers(await fetchOffers());
    } catch {
      // A missed poll is fine; the next one comes in a few seconds.
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void reload();
    }, POLL_MS);
    let source: EventSource | null = null;
    try {
      source = new EventSource(buildUrl(apiBaseUrl(), "/rider/offers/stream"), { withCredentials: true });
      source.addEventListener("offer", () => void reload());
      source.addEventListener("offer_withdrawn", () => void reload());
      source.onerror = () => {
        source?.close();
        source = null;
      };
    } catch {
      source = null;
    }
    return () => {
      window.clearInterval(timer);
      source?.close();
    };
  }, [reload]);

  const drop = useCallback((id: string) => setOffers((list) => list.filter((o) => o.id !== id)), []);

  async function accept(offer: RiderOffer) {
    setBusy(offer.id);
    try {
      await acceptOffer(offer.id);
      toast({ tone: "success", title: t.offer.accepted });
      router.refresh();
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : "unknown";
      toast({ tone: "danger", title: errors[code as keyof Messages["errors"]] || errors.unknown });
      if (GONE.has(code)) drop(offer.id);
      if (code === "RIDER_BUSY") router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function decline(offer: RiderOffer) {
    drop(offer.id);
    await declineOffer(offer.id).catch(() => undefined);
  }

  if (offers.length === 0) {
    return (
      <section aria-labelledby="rider-waiting" className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-strong px-6 py-10 text-center" data-testid="rider-waiting">
        <Radar aria-hidden="true" className="size-10 text-brand-ink motion-safe:animate-pulse" />
        <h1 id="rider-waiting" className="text-xl font-semibold">
          {t.online.title}
        </h1>
        <p className="text-base text-fg-muted">{t.online.body}</p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4" aria-live="polite">
      <h1 className="sr-only">{t.offer.title}</h1>
      {offers.map((offer) => (
        <OfferTicket
          key={offer.id}
          offer={offer}
          locale={locale}
          t={t}
          busy={busy === offer.id}
          onAccept={() => void accept(offer)}
          onDecline={() => void decline(offer)}
          onExpire={() => drop(offer.id)}
        />
      ))}
    </div>
  );
}
