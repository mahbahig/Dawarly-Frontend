"use client";

import { useLocaleRouter as useRouter } from "@/components/i18n/Link";
import { useId, useState, type ChangeEvent } from "react";
import { Alert, Button } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n/messages/ar";
import { MAX_IMPORT_BYTES, setSourceActive, syncSheet, uploadStockFile, type SyncSource } from "@/lib/shop/imports";

/** Starts an import (upload a file, or read the sheet now) and pauses or resumes the source. */
export function ImportActions({ t, orgId, source }: { t: Messages; orgId: string; source: SyncSource }) {
  const s = t.imports.source;
  const router = useRouter();
  const inputId = useId();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  async function run(key: string, action: () => Promise<unknown>, done?: string) {
    setBusy(key);
    setMessage(null);
    try {
      await action();
      if (done) setMessage({ tone: "success", text: done });
      router.refresh();
    } catch (cause) {
      setMessage({ tone: "danger", text: (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown });
    } finally {
      setBusy(null);
    }
  }

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setMessage({ tone: "danger", text: s.tooLarge });
      return;
    }
    void run("upload", () => uploadStockFile(orgId, source.id, file), s.started);
  }

  return (
    <div className="flex flex-col gap-3">
      {message && <Alert tone={message.tone} title={message.text} />}
      <div className="flex flex-wrap items-center gap-3">
        {source.isActive && source.kind === "upload" && (
          <div className="flex flex-col gap-1">
            <label
              htmlFor={inputId}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-md bg-brand px-4 font-medium text-brand-fg hover:bg-brand-hover"
            >
              {busy === "upload" ? s.uploading : s.upload}
            </label>
            <input
              id={inputId}
              type="file"
              accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              disabled={busy !== null}
              onChange={onFile}
            />
            <p className="text-sm text-fg-muted">{s.uploadHint}</p>
          </div>
        )}
        {source.isActive && source.kind === "google_sheet" && (
          <Button loading={busy === "sync"} loadingLabel={s.syncing} disabled={busy !== null} onClick={() => void run("sync", () => syncSheet(orgId, source.id), s.started)}>
            {s.sync}
          </Button>
        )}
        <Button
          variant={source.isActive ? "ghost" : "secondary"}
          size="sm"
          loading={busy === "active"}
          disabled={busy !== null}
          onClick={() => void run("active", () => setSourceActive(orgId, source.id, !source.isActive))}
        >
          {source.isActive ? s.pause : s.resume}
        </Button>
      </div>
    </div>
  );
}
