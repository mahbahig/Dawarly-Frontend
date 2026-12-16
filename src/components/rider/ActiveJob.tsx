"use client";

import { Map as MapIcon, Phone, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button, OtpInput, Textarea, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { cx } from "@/lib/cx";
import { fillTemplate, formatMoney, type Locale } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import { handOver, reportRefusal } from "@/lib/rider/api";
import type { RiderJob } from "@/lib/rider/schemas";

const linkButton =
  "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 text-base font-medium text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** Where the job is: shop, buyer, done. A real sequence, so it reads as one. */
function Steps({ at, t }: { at: 0 | 1 | 2; t: Messages["riderApp"]["job"] }) {
  const steps = [t.steps.shop, t.steps.buyer, t.steps.done];
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label={steps.join(", ")}>
      {steps.map((label, i) => (
        <li key={label} aria-current={i === at ? "step" : undefined} className="flex flex-col gap-1.5">
          <span aria-hidden="true" className={cx("h-1.5 rounded-full", i <= at ? "bg-brand" : "bg-surface-muted")} />
          <span className={cx("text-sm", i === at ? "font-semibold text-fg" : "text-fg-muted")}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

function Place({ lines, phone, map, t }: { lines: ReactNode; phone: string | null; map: string | null; t: Messages["riderApp"]["job"] }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-col gap-1">{lines}</div>
      {(phone || map) && (
        <div className="flex gap-2">
          {phone && (
            <a href={`tel:${phone}`} className={linkButton}>
              <Phone aria-hidden="true" className="size-5" />
              {t.call}
            </a>
          )}
          {map && (
            <a href={map} target="_blank" rel="noopener noreferrer" className={linkButton}>
              <MapIcon aria-hidden="true" className="size-5" />
              {t.map}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function Cash({ label, amount, note }: { label: string; amount: string; note?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-surface-muted px-4 py-3">
      <p className="text-base text-fg-muted">{label}</p>
      <p className="text-3xl font-bold tabular-nums" data-testid="job-cash">
        {amount}
      </p>
      {note && <p className="text-base text-fg-muted">{note}</p>}
    </div>
  );
}

/**
 * The rider's job in hand (F11). One task per screen: get to the shop and
 * take the pickup code; get to the buyer and take the delivery code (or the
 * refusal). The buyer's details come with the job only while it is active
 * and are not kept: after the handover the page reloads without them.
 */
export function ActiveJob({ job, locale, t, errors }: { job: RiderJob; locale: Locale; t: Messages["riderApp"]; errors: Messages["errors"] }) {
  const j = t.job;
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [codeError, setCodeError] = useState<string | undefined>();
  const [refusing, setRefusing] = useState(false);
  const money = (p: number) => formatMoney(p, locale);

  function explain(cause: unknown): string {
    if (!(cause instanceof ApiError)) return errors.unknown;
    if (cause.code === "HANDOVER_CODE_INVALID") {
      const left = cause.details?.find((d) => typeof d.attemptsLeft === "number")?.attemptsLeft;
      return typeof left === "number" ? fillTemplate(j.wrongCode, { count: String(left) }) : errors.HANDOVER_CODE_INVALID;
    }
    return errors[cause.code as keyof Messages["errors"]] || errors.unknown;
  }

  async function run(event: FormEvent<HTMLFormElement>, act: (data: FormData) => Promise<unknown>, done: string) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setCodeError(undefined);
    try {
      await act(data);
      toast({ tone: "success", title: done });
      setRefusing(false);
      router.refresh();
    } catch (cause) {
      const message = explain(cause);
      if (cause instanceof ApiError && cause.code.startsWith("HANDOVER_CODE")) setCodeError(message);
      else toast({ tone: "danger", title: message });
      if (cause instanceof ApiError && cause.code === "JOB_STATUS_CONFLICT") router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const shopMap = job.pickup.location
    ? `https://www.google.com/maps/dir/?api=1&destination=${job.pickup.location.latitude},${job.pickup.location.longitude}`
    : null;
  const shopLines = (
    <>
      <p className="text-xl font-semibold">{job.shop.name}</p>
      <p>{job.pickup.address ?? job.pickup.area}</p>
      {job.pickup.address && <p className="text-base text-fg-muted">{job.pickup.area}</p>}
    </>
  );

  // A refused part going back: the shop confirms it, nothing for the rider to enter.
  if (job.kind === "return") {
    return (
      <section aria-labelledby="job-title" className="flex flex-col gap-4" data-testid="active-job" data-step="return">
        <h1 id="job-title" className="flex items-center gap-2 text-2xl font-bold">
          <Undo2 aria-hidden="true" className="size-6 shrink-0 text-warning-ink rtl:-scale-x-100" />
          {fillTemplate(j.back, { shop: job.shop.name })}
        </h1>
        <p>{j.backBody}</p>
        <Place lines={shopLines} phone={job.pickup.phone} map={shopMap} t={j} />
      </section>
    );
  }

  const atShop = job.status === "assigned";
  const buyer = job.buyer;
  const buyerMap = buyer ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${buyer.addressLine}, ${job.dropoff.area}`)}` : null;

  return (
    <section aria-labelledby="job-title" className="flex flex-1 flex-col gap-4" data-testid="active-job" data-step={atShop ? "shop" : "buyer"}>
      <Steps at={atShop ? 0 : 1} t={j} />
      <h1 id="job-title" className="text-2xl font-bold">
        {atShop ? fillTemplate(j.toShop, { shop: job.shop.name }) : fillTemplate(j.toBuyer, { name: buyer?.name ?? job.dropoff.area })}
      </h1>

      {atShop ? (
        <>
          <Place lines={shopLines} phone={job.pickup.phone} map={shopMap} t={j} />
          <Cash label={j.payShop} amount={money(job.money.cashToPayPiastres)} />
        </>
      ) : (
        <>
          <Place
            lines={
              buyer ? (
                <>
                  <p className="text-xl font-semibold" data-testid="buyer-name">
                    {buyer.name}
                  </p>
                  <p dir="auto">{buyer.addressLine}</p>
                  <p className="text-base text-fg-muted">{job.dropoff.area}</p>
                  {buyer.landmark && <p className="text-base">{fillTemplate(j.landmark, { text: buyer.landmark })}</p>}
                  {buyer.notes && <p className="text-base">{fillTemplate(j.notes, { text: buyer.notes })}</p>}
                </>
              ) : (
                <p className="text-xl font-semibold">{job.dropoff.area}</p>
              )
            }
            phone={buyer?.phone ?? null}
            map={buyerMap}
            t={j}
          />
          {buyer && <p className="-mt-2 text-sm text-fg-muted">{j.privacy}</p>}
          <Cash label={j.collectBuyer} amount={money(job.money.cashToCollectPiastres)} note={fillTemplate(j.fee, { amount: money(job.money.riderFeePiastres) })} />
        </>
      )}

      {refusing ? (
        <form
          aria-labelledby="refuse-title"
          className="flex flex-col gap-4 rounded-xl border border-danger/40 bg-danger-soft/40 p-4"
          onSubmit={(event) => void run(event, (data) => reportRefusal(job.id, String(data.get("code") ?? ""), String(data.get("reason") ?? "").trim()), j.refused)}
          data-testid="refuse-form"
        >
          <h2 id="refuse-title" className="text-xl font-semibold">
            {j.refuseTitle}
          </h2>
          <p className="text-base">{j.refuseBody}</p>
          <Textarea name="reason" label={j.reason} required minLength={3} maxLength={300} rows={3} />
          <OtpInput name="code" label={j.deliveryCode} error={codeError} required />
          <div className="flex flex-col gap-2">
            <Button type="submit" variant="danger" size="xl" fullWidth loading={busy}>
              {j.confirmRefusal}
            </Button>
            <Button type="button" variant="ghost" size="lg" fullWidth disabled={busy} onClick={() => (setRefusing(false), setCodeError(undefined))}>
              {j.keep}
            </Button>
          </div>
        </form>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => void run(event, (data) => handOver(job.id, atShop ? "pickup" : "deliver", String(data.get("code") ?? "")), atShop ? j.pickedUp : j.delivered)}
          data-testid="handover-form"
        >
          <OtpInput name="code" label={atShop ? j.pickupCode : j.deliveryCode} hint={atShop ? j.pickupHint : j.deliveryHint} error={codeError} required />
          {!atShop && (
            <button
              type="button"
              className="self-start rounded-md py-2 text-base font-medium text-danger-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-focus"
              onClick={() => (setRefusing(true), setCodeError(undefined))}
            >
              {j.refuses}
            </button>
          )}
          <div className="sticky bottom-20 mt-2 bg-bg pt-2">
            <Button type="submit" size="xl" fullWidth loading={busy}>
              {atShop ? j.confirmPickup : j.confirmDelivery}
            </Button>
          </div>
        </form>
      )}

    </section>
  );
}
