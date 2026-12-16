"use client";

import { ArrowRight, Bike, LockOpen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { DecisionButton } from "@/components/admin/DecisionButton";
import { Alert, Button, Dialog, Select, useToast } from "@/components/ui";
import { assignJob, unlockCode, type AdminJob } from "@/lib/admin/ops";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";

/** Shop and pickup district, then the drop-off district; the arrow follows the reading direction. */
export function JobRoute({ job }: { job: Pick<AdminJob, "shopName" | "pickupArea" | "dropoffArea"> }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5">
      <span>
        {job.shopName} · {job.pickupArea}
      </span>
      <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 rtl:-scale-x-100" />
      <span>{job.dropoffArea}</span>
    </span>
  );
}

/** Gives a waiting delivery to a free active rider (the API still checks busy and the cash limit). */
export function AssignJob({ job, riders, t, errors, close }: { job: AdminJob; riders: Array<{ id: string; label: string }>; t: Messages["adminOps"]; errors: Messages["errors"]; close: string }) {
  const a = t.deliveries.assign;
  const router = useRouter();
  const toast = useToast();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(riderId: string) {
    setBusy(true);
    setError(null);
    try {
      await assignJob(job.id, riderId);
      setOpen(false);
      toast({ tone: "success", title: a.done });
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && errors[cause.code as keyof Messages["errors"]]) || errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button size="sm" icon={<Bike aria-hidden="true" className="size-4" />} onClick={() => (setOpen(true), setError(null))}>
        {a.button}
      </Button>
      <Dialog
        open={open}
        onClose={() => !busy && setOpen(false)}
        title={a.title}
        description={<JobRoute job={job} />}
        closeLabel={close}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              {t.cancel}
            </Button>
            <Button type="submit" form={formId} loading={busy} disabled={riders.length === 0}>
              {a.submit}
            </Button>
          </>
        }
      >
        <form
          id={formId}
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const riderId = String(new FormData(event.currentTarget).get("riderId") ?? "");
            if (riderId) void submit(riderId);
          }}
        >
          {riders.length === 0 ? (
            <Alert tone="warning" title={a.none} />
          ) : (
            <Select name="riderId" label={a.rider} hint={a.hint} required defaultValue={riders[0].id} options={riders.map((r) => ({ value: r.id, label: r.label }))} />
          )}
          {error && <Alert tone="danger" title={error} />}
        </form>
      </Dialog>
    </>
  );
}

export function UnlockCode({ job, kind, t, errors, close }: { job: AdminJob; kind: "pickup" | "delivery"; t: Messages["adminOps"]; errors: Messages["errors"]; close: string }) {
  const u = t.deliveries.unlock;
  const what = { kind: u[kind] };
  return (
    <DecisionButton
      label={fillTemplate(u.button, what)}
      icon={<LockOpen aria-hidden="true" className="size-4" />}
      title={fillTemplate(u.title, what)}
      effects={u.effects}
      confirmLabel={fillTemplate(u.button, what)}
      done={u.done}
      action={() => unlockCode(job.id, kind)}
      t={t}
      errors={errors}
      close={close}
    />
  );
}
