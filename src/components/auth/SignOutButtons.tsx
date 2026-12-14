"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useState } from "react";
import { Alert, Button } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { signOut, signOutEverywhere } from "@/lib/auth/api";
import type { Locale } from "@/lib/i18n/config";

export interface SignOutText {
  signOut: string;
  signOutEverywhere: string;
  signOutEverywhereHint: string;
  working: string;
}

export function SignOutButtons({ text, errors }: { locale: Locale; text: SignOutText; errors: Record<string, string> }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"one" | "all" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: "one" | "all") {
    setBusy(kind);
    setError(null);
    try {
      await (kind === "one" ? signOut() : signOutEverywhere());
    } catch (cause) {
      // An expired session is already signed out; anything else is shown.
      if (!(cause instanceof ApiError && cause.status === 401)) {
        setBusy(null);
        setError((cause instanceof ApiError && errors[cause.code]) || errors.unknown);
        return;
      }
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <Alert tone="danger" title={error} />}
      <Button variant="secondary" onClick={() => run("one")} loading={busy === "one"} loadingLabel={text.working} disabled={busy !== null}>
        {text.signOut}
      </Button>
      <div className="flex flex-col gap-1">
        <Button variant="danger" onClick={() => run("all")} loading={busy === "all"} loadingLabel={text.working} disabled={busy !== null}>
          {text.signOutEverywhere}
        </Button>
        <p className="text-sm text-fg-muted">{text.signOutEverywhereHint}</p>
      </div>
    </div>
  );
}
