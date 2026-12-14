"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Locale } from "@/lib/i18n/config";
import { addVehicle } from "@/lib/vehicles/api";
import { VehiclePicker, type PickerText, type VehicleChoice } from "./VehiclePicker";

/** The picker, saving the choice to the signed-in user's garage. */
export function GarageAdd({
  locale,
  text,
  confirmLabel,
  addedLabel,
  errors,
}: {
  locale: Locale;
  text: PickerText;
  confirmLabel: string;
  addedLabel: string;
  errors: Record<string, string>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  // A new key starts the picker again after a save.
  const [round, setRound] = useState(0);

  async function save(choice: VehicleChoice) {
    setBusy(true);
    setError(null);
    setAdded(false);
    try {
      await addVehicle({ generationId: choice.generation.id, variantId: choice.variant?.id ?? null, year: choice.year });
      setAdded(true);
      setRound((n) => n + 1);
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && errors[cause.code]) || errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <Alert tone="danger" title={error} />}
      {added && <Alert tone="success" title={addedLabel} />}
      <VehiclePicker key={round} locale={locale} text={text} confirmLabel={confirmLabel} busy={busy} onConfirm={save} />
    </div>
  );
}
