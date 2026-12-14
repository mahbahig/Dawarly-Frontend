"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useState, type FormEvent } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import { activateVehicle, removeVehicle, updateVehicle } from "@/lib/vehicles/api";

export type GarageText = Messages["garage"];

/** Use for search, rename and remove, for one garage vehicle. */
export function VehicleActions({
  id,
  name,
  nickname,
  isActive,
  text,
  errors,
}: {
  id: string;
  name: string;
  nickname: string | null;
  isActive: boolean;
  text: GarageText;
  errors: Record<string, string>;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "rename" | "remove">("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setMode("idle");
      router.refresh();
    } catch (cause) {
      setError((cause instanceof ApiError && errors[cause.code]) || errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  function onRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("nickname");
    void run(() => updateVehicle(id, { nickname: typeof value === "string" ? value : "" }));
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert tone="danger" title={error} />}

      {mode === "rename" && (
        <form onSubmit={onRename} className="flex flex-col gap-3" aria-label={text.rename}>
          <Input name="nickname" label={text.nickname} hint={text.nicknameHint} defaultValue={nickname ?? ""} maxLength={40} autoFocus />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={busy} loadingLabel={text.save}>
              {text.save}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setMode("idle")} disabled={busy}>
              {text.cancel}
            </Button>
          </div>
        </form>
      )}

      {mode === "remove" && (
        <div role="group" aria-label={text.remove} className="flex flex-col gap-3">
          <p>{fillTemplate(text.removeConfirm, { name })}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="danger" loading={busy} loadingLabel={text.removeYes} onClick={() => run(() => removeVehicle(id))}>
              {text.removeYes}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMode("idle")} disabled={busy}>
              {text.cancel}
            </Button>
          </div>
        </div>
      )}

      {mode === "idle" && (
        <div className="flex flex-wrap gap-2">
          {!isActive && (
            <Button size="sm" loading={busy} loadingLabel={text.setActive} onClick={() => run(() => activateVehicle(id))}>
              {text.setActive}
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => setMode("rename")} disabled={busy}>
            {text.rename}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode("remove")} disabled={busy}>
            {text.remove}
          </Button>
        </div>
      )}
    </div>
  );
}
