"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Alert, Button } from "@/components/ui";
import { apiBaseUrl, buildUrl } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { withSessionRefresh } from "@/lib/auth/api";
import type { Messages } from "@/lib/i18n/messages/ar";

/**
 * Downloads the sign-ups as CSV. Fetched with the session (refreshed when it
 * expired) rather than a plain link, so an expired session never lands the
 * admin on a raw error page. The API records the export in the audit log.
 */
export function LeadsDownload({ type, label, errors }: { type?: "shop" | "rider"; label: string; errors: Messages["errors"] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const blob = await withSessionRefresh(async () => {
        const response = await fetch(buildUrl(apiBaseUrl(), "/admin/leads/export", { type }), { credentials: "include", cache: "no-store" });
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as { code?: string } | null;
          throw new ApiError(response.status, body?.code ?? "UNKNOWN", response.headers.get("X-Request-Id"));
        }
        return response.blob();
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `dawarly-leads${type ? `-${type}` : ""}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError((cause instanceof ApiError && errors[cause.code as keyof Messages["errors"]]) || errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant="secondary" size="sm" loading={busy} icon={<Download aria-hidden="true" className="size-4" />} onClick={() => void download()} data-testid="leads-download">
        {label}
      </Button>
      {error && <Alert tone="danger" title={error} />}
    </div>
  );
}
