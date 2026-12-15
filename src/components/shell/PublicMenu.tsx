"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * The public header's menu on phones: a drawer from the reading end with
 * whatever the header passes (search, links, appearance, language). A native
 * modal dialog: focus is trapped and Escape closes it. Following a link
 * inside closes it too.
 */
export function PublicMenu({ openLabel, title, closeLabel, children }: { openLabel: string; title: string; closeLabel: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={openLabel}
        aria-expanded={open}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-fg hover:bg-surface-muted md:hidden"
      >
        <Menu aria-hidden="true" className="size-6" />
      </button>
      <dialog
        ref={ref}
        aria-label={title}
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === ref.current) return setOpen(false);
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className="shell-drawer fixed inset-y-0 start-0 m-0 h-dvh max-h-dvh w-[min(22rem,88vw)] bg-surface p-0 text-fg shadow-lg"
      >
        {open && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
              <span className="text-lg font-semibold">{title}</span>
              <button type="button" onClick={() => setOpen(false)} aria-label={closeLabel} className="inline-flex size-11 items-center justify-center rounded-md hover:bg-surface-muted">
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">{children}</div>
          </div>
        )}
      </dialog>
    </>
  );
}
