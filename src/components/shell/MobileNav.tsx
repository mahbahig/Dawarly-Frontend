"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SidebarBody, type SidebarProps } from "./Sidebar";

/**
 * Phones (nShare): the burger opens the full dark sidebar as a drawer from the
 * reading start, over a scrim; choosing a page closes it.
 */
export function MobileNav({ closeLabel, language, appearance, ...props }: SidebarProps & { closeLabel: string; language?: ReactNode; appearance?: ReactNode }) {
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
        aria-label={props.t.openMenu}
        aria-expanded={open}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-fg hover:bg-brand-subtle md:hidden"
      >
        <Menu aria-hidden="true" className="size-6" />
      </button>
      <dialog
        ref={ref}
        aria-label={props.t.menuTitle}
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClick={(event) => event.target === ref.current && setOpen(false)}
        className="shell-drawer fixed inset-y-0 start-0 m-0 h-dvh max-h-dvh w-(--sidebar-width) max-w-[85vw] bg-transparent p-0"
      >
        {open && (
          <div className="relative h-full">
            <SidebarBody
              {...props}
              onNavigate={() => setOpen(false)}
              toggle={
                <button type="button" onClick={() => setOpen(false)} aria-label={closeLabel} className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-shell-fg hover:bg-shell-hover">
                  <X aria-hidden="true" className="size-5" />
                </button>
              }
              context={
                <>
                  {props.context}
                  {language && <div className="mt-3 [&_button]:text-shell-fg">{language}</div>}
                  {appearance && <div className="mt-3 rounded-lg bg-surface p-3 text-fg">{appearance}</div>}
                </>
              }
            />
          </div>
        )}
      </dialog>
    </>
  );
}
