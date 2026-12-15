"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Button } from "./Button";

/**
 * A modal dialog on the native <dialog> element: the browser traps focus,
 * makes the page behind inert, closes on Escape, and returns focus to what
 * opened it. `variant="drawer"` slides in from the reading start (mobile nav).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  closeLabel,
  variant = "dialog",
  size = "md",
  hideTitle = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  closeLabel: string;
  variant?: "dialog" | "drawer";
  size?: "sm" | "md" | "lg";
  hideTitle?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
      className={cx(
        "ui-dialog bg-surface-raised p-0 text-fg shadow-lg backdrop:bg-transparent",
        variant === "drawer"
          ? "ui-drawer fixed inset-y-0 ms-auto me-0 h-dvh max-h-dvh w-[min(480px,100vw)] max-w-none rounded-s-xl max-md:rounded-none"
          : cx("m-auto w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] rounded-xl", size === "sm" ? "max-w-[400px]" : size === "lg" ? "max-w-[720px]" : "max-w-[560px]"),
      )}
    >
      {open && (
        <div className={cx("flex flex-col", variant === "drawer" ? "h-full" : "max-h-[85dvh]")}>
          <div className={cx("flex items-start justify-between gap-4 px-6 pt-6", size === "lg" && "px-8 pt-8", hideTitle && "sr-only")}>
            <div className="flex flex-col gap-1">
              <h2 id={titleId} className="text-lg font-semibold">
                {title}
              </h2>
              {description && (
                <div id={descriptionId} className="text-sm text-fg-muted">
                  {description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="-me-2 -mt-2 inline-flex size-9 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-surface-muted hover:text-fg"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          {children && <div className={cx("min-h-0 flex-1 overflow-y-auto px-6 pt-5 pb-6", size === "lg" && "px-8 pb-8", hideTitle && "pt-6")}>{children}</div>}
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/**
 * Asks before a destructive or sensitive action. `onConfirm` may be async: the
 * confirm button shows progress, and the dialog closes only when it succeeds
 * (a thrown error keeps it open; the caller reports it, e.g. with a toast).
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  closeLabel,
  busyLabel,
  tone = "danger",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<unknown> | unknown;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  closeLabel: string;
  busyLabel?: string;
  tone?: "danger" | "primary";
}) {
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch {
      // The caller has reported the failure; stay open so it can be retried.
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onClose={() => !busy && onClose()}
      title={title}
      description={description}
      closeLabel={closeLabel}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={() => void confirm()} loading={busy} loadingLabel={busyLabel}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
