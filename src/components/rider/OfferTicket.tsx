"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { cx } from "@/lib/cx";
import { fillTemplate, formatMoney, type Locale } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import type { RiderOffer } from "@/lib/rider/schemas";

/**
 * A job offer as a ticket: the route from the shop to the buyer's district,
 * the three amounts, and the time left draining along its top edge. The
 * seconds are also written out, so colour and motion are never the only cue.
 */
export function OfferTicket({
  offer,
  locale,
  t,
  busy,
  onAccept,
  onDecline,
  onExpire,
}: {
  offer: RiderOffer;
  locale: Locale;
  t: Messages["riderApp"];
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onExpire: () => void;
}) {
  const o = t.offer;
  const deadline = Date.parse(offer.expiresAt);
  // Time left and the offer's length as first seen (the bar's 100%).
  const [clock, setClock] = useState<{ left: number; total: number } | null>(null);
  const expired = useRef(false);

  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, deadline - Date.now());
      setClock((c) => ({ left: ms, total: c?.total ?? Math.max(ms, 1000) }));
      if (ms === 0 && !expired.current) {
        expired.current = true;
        onExpire();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [deadline, onExpire]);

  const seconds = clock === null ? null : Math.ceil(clock.left / 1000);
  const share = clock === null ? 1 : clock.left / clock.total;
  const urgent = seconds !== null && seconds <= 10;
  const job = offer.job;
  const money = (p: number) => formatMoney(p, locale);

  return (
    <article aria-labelledby={`offer-${offer.id}`} data-testid="offer-ticket" className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <div className="h-1.5 bg-surface-muted" aria-hidden="true">
        <div
          className={cx("h-full motion-safe:transition-[inline-size] motion-safe:duration-1000 motion-safe:ease-linear", urgent ? "bg-danger" : "bg-brand")}
          style={{ inlineSize: `${Math.round(share * 1000) / 10}%` }}
        />
      </div>
      <div className="flex flex-col gap-4 p-4">
        <header className="flex items-baseline justify-between gap-3">
          <h2 id={`offer-${offer.id}`} className="text-xl font-semibold">
            {job.kind === "return" ? o.titleReturn : o.title}
          </h2>
          <p className={cx("shrink-0 text-base font-semibold tabular-nums", urgent ? "text-danger-ink" : "text-fg-muted")} aria-live="off" data-testid="offer-seconds">
            {seconds === null ? " " : fillTemplate(o.seconds, { count: String(seconds) })}
          </p>
        </header>

        {/* The route: two stops joined by a line, start to end of the trip. */}
        <ol className="relative flex flex-col gap-4 ps-7">
          <span aria-hidden="true" className="absolute start-[7px] top-3 bottom-3 w-0.5 rounded-full bg-border-strong" />
          <li className="relative">
            <span aria-hidden="true" className="absolute -start-7 top-1.5 size-4 rounded-full border-4 border-brand bg-surface" />
            <p className="text-sm text-fg-muted">{o.from}</p>
            <p className="font-semibold">
              {job.shop.name} <span className="font-normal text-fg-muted">· {job.pickup.area}</span>
            </p>
          </li>
          <li className="relative">
            <span aria-hidden="true" className="absolute -start-7 top-1.5 size-4 rounded-full bg-brand" />
            <p className="text-sm text-fg-muted">{o.to}</p>
            <p className="font-semibold">{job.dropoff.area}</p>
          </li>
        </ol>

        <dl className="flex flex-col gap-1 border-t border-border pt-3">
          {job.money.cashToPayPiastres > 0 && (
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-fg-muted">{o.pay}</dt>
              <dd className="font-semibold tabular-nums">{money(job.money.cashToPayPiastres)}</dd>
            </div>
          )}
          {job.money.cashToCollectPiastres > 0 && (
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-fg-muted">{o.collect}</dt>
              <dd className="font-semibold tabular-nums">{money(job.money.cashToCollectPiastres)}</dd>
            </div>
          )}
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <dt className="font-semibold">{o.earn}</dt>
            <dd className="text-3xl font-bold text-success-ink tabular-nums" data-testid="offer-fee">
              {money(job.money.riderFeePiastres)}
            </dd>
          </div>
        </dl>

        <div className="grid grid-cols-[1fr_2fr] gap-2">
          <Button size="xl" variant="secondary" disabled={busy} onClick={onDecline}>
            {o.decline}
          </Button>
          <Button size="xl" loading={busy} onClick={onAccept}>
            {o.accept}
          </Button>
        </div>
      </div>
    </article>
  );
}
