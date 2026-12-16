"use client";

import { UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DecisionButton } from "@/components/admin/DecisionButton";
import { Alert, Button, Input, Select, useToast } from "@/components/ui";
import { addRider, setRiderStatus, VEHICLE_TYPES, type AdminRider } from "@/lib/admin/ops";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import { normalizeEgyptianMobile } from "@/lib/phone";

/** Adds a rider by phone (the API creates the account if needed; they sign in with a code). */
export function AddRider({ t, errors }: { t: Messages["adminOps"]; errors: Messages["errors"] }) {
  const r = t.riders.add;
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [phoneError, setPhoneError] = useState<string>();
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const phone = normalizeEgyptianMobile(String(data.get("phone") ?? ""));
    const vehicle = VEHICLE_TYPES.find((v) => v === data.get("vehicleType")) ?? "motorcycle";
    if (!phone) return setPhoneError(r.phoneError);
    setPhoneError(undefined);
    setError(null);
    setBusy(true);
    try {
      await addRider(phone, vehicle);
      form.reset();
      toast({ tone: "success", title: r.done });
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && errors[cause.code as keyof Messages["errors"]]) || errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate aria-label={r.title} className="flex flex-col gap-4" data-testid="add-rider">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input name="phone" label={r.phone} type="tel" inputMode="tel" autoComplete="off" dir="ltr" required error={phoneError} />
        <Select name="vehicleType" label={r.vehicle} defaultValue="motorcycle" options={VEHICLE_TYPES.map((v) => ({ value: v, label: t.riders.vehicles[v] }))} />
      </div>
      {error && <Alert tone="danger" title={error} />}
      <Button type="submit" loading={busy} icon={<UserPlus aria-hidden="true" className="size-4" />} className="self-start">
        {r.submit}
      </Button>
    </form>
  );
}

export function RiderAction({ rider, t, errors, close }: { rider: AdminRider; t: Messages["adminOps"]; errors: Messages["errors"]; close: string }) {
  const name = { name: rider.displayName ?? rider.phone };
  if (rider.status === "active") {
    const a = t.riders.suspend;
    return (
      <DecisionButton label={a.button} variant="secondary" title={fillTemplate(a.title, name)} effects={a.effects} confirmLabel={a.button} tone="danger" reason done={a.done} action={(reason) => setRiderStatus(rider.id, "suspended", reason)} t={t} errors={errors} close={close} />
    );
  }
  const a = t.riders.reactivate;
  return <DecisionButton label={a.button} variant="secondary" title={fillTemplate(a.title, name)} effects={a.effects} confirmLabel={a.button} done={a.done} action={() => setRiderStatus(rider.id, "active")} t={t} errors={errors} close={close} />;
}
