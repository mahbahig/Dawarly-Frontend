"use client";

import { CheckCircle2, Info, TriangleAlert, X, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/cx";

export type ToastTone = "success" | "danger" | "info" | "warning";
interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
}

const ToastContext = createContext<(toast: Omit<ToastItem, "id">) => void>(() => {});

/** Short feedback after an action ("Saved", "Session ended"). */
export function useToast() {
  return useContext(ToastContext);
}

const ICONS = { success: CheckCircle2, danger: XCircle, info: Info, warning: TriangleAlert } as const;
const TONES: Record<ToastTone, string> = {
  success: "text-success-ink",
  danger: "text-danger-ink",
  info: "text-info-ink",
  warning: "text-warning-ink",
};

/**
 * Toasts at the reading end of the bottom edge. Announced politely (errors
 * assertively), dismissible, gone after a few seconds (longer for errors).
 * Mounted once in the root layout.
 */
export function ToastProvider({ children, dismissLabel }: { children: ReactNode; dismissLabel: string }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const next = useRef(0);
  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const show = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = ++next.current;
      setToasts((list) => [...list.slice(-3), { ...toast, id }]);
      window.setTimeout(() => dismiss(id), toast.tone === "danger" ? 8000 : 4500);
    },
    [dismiss],
  );
  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-(--z-toast) flex flex-col items-end gap-2 sm:inset-x-auto sm:end-4">
        <div role="status" aria-live="polite" className="contents">
          {toasts.filter((t) => t.tone !== "danger").map((t) => <ToastCard key={t.id} toast={t} onDismiss={dismiss} dismissLabel={dismissLabel} />)}
        </div>
        <div role="alert" aria-live="assertive" className="contents">
          {toasts.filter((t) => t.tone === "danger").map((t) => <ToastCard key={t.id} toast={t} onDismiss={dismiss} dismissLabel={dismissLabel} />)}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss, dismissLabel }: { toast: ToastItem; onDismiss: (id: number) => void; dismissLabel: string }) {
  const Icon = ICONS[toast.tone];
  return (
    <div
      data-testid="toast"
      className="pointer-events-auto flex w-full animate-pop-in items-start gap-3 rounded-lg border border-border bg-surface-raised p-3 text-sm text-fg shadow-lg sm:w-96"
    >
      <Icon aria-hidden="true" className={cx("mt-0.5 size-5 shrink-0", TONES[toast.tone])} />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{toast.title}</p>
        {toast.description && <p className="mt-0.5 text-fg-muted">{toast.description}</p>}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label={dismissLabel}
        className="-m-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-fg-subtle hover:bg-surface-muted hover:text-fg"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
