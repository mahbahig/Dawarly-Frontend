"use client";

import { Download, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, useToast } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { exportLink, requestExport, type ShopExport } from "@/lib/shop/exports";

/**
 * A ready file downloads through a link made at the click (links last minutes,
 * the page may have been open longer). A deleted or failed export can be made
 * again with the same choices.
 */
export function ExportFileAction({ orgId, item, ready, t }: { orgId: string; item: ShopExport; ready: boolean; t: Messages }) {
  const x = t.shopExports;
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const fail = (cause: unknown) =>
    toast({ tone: "danger", title: (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown });

  async function download() {
    setBusy(true);
    try {
      const link = await exportLink(orgId, item.id);
      if (link) window.location.assign(link);
      else {
        toast({ tone: "info", title: x.linkGone });
        router.refresh();
      }
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }

  async function again() {
    setBusy(true);
    try {
      await requestExport(orgId, { dataset: item.dataset, format: item.format, ...item.filters });
      toast({ tone: "success", title: x.started });
      router.refresh();
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }

  if (ready) {
    return (
      <Button size="sm" variant="secondary" loading={busy} icon={<Download aria-hidden="true" className="size-4" />} onClick={() => void download()}>
        {x.download}
      </Button>
    );
  }
  if (item.status === "failed" || item.status === "expired" || item.status === "done") {
    return (
      <Button size="sm" variant="ghost" loading={busy} icon={<RotateCcw aria-hidden="true" className="size-4" />} onClick={() => void again()}>
        {x.again}
      </Button>
    );
  }
  return null;
}
