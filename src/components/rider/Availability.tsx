"use client";

import { MapPin, Power } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Alert, Button, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { sendLocation, setOnline } from "@/lib/rider/api";

const LOCATION_EVERY_MS = 30_000;
// The server forgets a rider 5 minutes after the last sign of life (B13).
const HEARTBEAT_MS = 2 * 60_000;

function position(timeout = 10_000): Promise<GeolocationPosition | null> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) return Promise.resolve(null);
  return new Promise((resolve) => navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), { enableHighAccuracy: true, timeout, maximumAge: 30_000 }));
}

/**
 * Keeps an online rider visible to dispatch: their position every 30 seconds
 * while the page is open (the browser asks first), or, without location, a
 * heartbeat so they stay online. Renders the "no location" note.
 */
function Presence({ t }: { t: Messages["riderApp"] }) {
  const [located, setLocated] = useState(true);
  const last = useRef(0);

  useEffect(() => {
    let watch: number | null = null;
    if ("geolocation" in navigator) {
      watch = navigator.geolocation.watchPosition(
        (p) => {
          setLocated(true);
          if (Date.now() - last.current < LOCATION_EVERY_MS) return;
          last.current = Date.now();
          void sendLocation(p.coords.latitude, p.coords.longitude).catch(() => undefined);
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) setLocated(false);
        },
        { enableHighAccuracy: true, maximumAge: 30_000 },
      );
    } else void Promise.resolve().then(() => setLocated(false));
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === "visible") void setOnline(true).catch(() => undefined);
    }, HEARTBEAT_MS);
    return () => {
      if (watch !== null) navigator.geolocation.clearWatch(watch);
      window.clearInterval(heartbeat);
    };
  }, []);

  return located ? null : <Alert tone="warning" title={t.online.noLocation} />;
}

/** Going online and offline, said plainly; the location note comes before the browser asks. */
export function Availability({ online, t, errors }: { online: boolean; t: Messages["riderApp"]; errors: Messages["errors"] }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function change(next: boolean) {
    setBusy(true);
    try {
      await setOnline(next);
      if (next) {
        const p = await position();
        if (p) await sendLocation(p.coords.latitude, p.coords.longitude).catch(() => undefined);
      }
      router.refresh();
    } catch (cause) {
      toast({ tone: "danger", title: (cause instanceof ApiError && errors[cause.code as keyof Messages["errors"]]) || errors.unknown });
    } finally {
      setBusy(false);
    }
  }

  if (!online) {
    return (
      <section aria-labelledby="rider-offline" className="flex flex-col gap-4" data-testid="rider-offline">
        <div className="flex items-center gap-2 text-base font-semibold text-fg-muted">
          <span aria-hidden="true" className="size-3 rounded-full border-2 border-fg-muted" />
          {t.status.offline}
        </div>
        <div className="flex flex-col gap-2">
          <h1 id="rider-offline" className="text-2xl font-bold">
            {t.offline.title}
          </h1>
          <p>{t.offline.body}</p>
        </div>
        <p className="flex gap-3 rounded-lg bg-surface-muted p-4 text-base">
          <MapPin aria-hidden="true" className="mt-1 size-5 shrink-0 text-brand-ink" />
          {t.offline.location}
        </p>
        <div className="sticky bottom-20 mt-auto pt-2">
          <Button size="xl" fullWidth loading={busy} icon={<Power aria-hidden="true" className="size-5" />} onClick={() => void change(true)}>
            {t.offline.go}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="rider-online" className="flex flex-col gap-3" data-testid="rider-online">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-base font-semibold text-success-ink">
          <span aria-hidden="true" className="relative flex size-3">
            <span className="absolute inset-0 rounded-full bg-success opacity-60 motion-safe:animate-ping" />
            <span className="relative size-3 rounded-full bg-success" />
          </span>
          {t.status.online}
        </p>
        <Button size="md" variant="secondary" loading={busy} icon={<Power aria-hidden="true" className="size-4" />} onClick={() => void change(false)}>
          {t.online.stop}
        </Button>
      </div>
      <Presence t={t} />
    </section>
  );
}
