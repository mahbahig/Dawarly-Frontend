"use client";

import { Check } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { cx } from "@/lib/cx";

const CloseContext = createContext<() => void>(() => {});

/**
 * A menu of actions or links opened from a button (WAI-ARIA menu button):
 * Enter, Space or ArrowDown open it on the first item; arrows, Home and End
 * move; Escape or Tab close it and focus returns to the button. It opens below
 * the button, aligned to the reading end (or start), in a layer above the page.
 */
export function DropdownMenu({
  label,
  trigger,
  align = "end",
  side = "bottom",
  children,
  className,
}: {
  /** The menu's accessible name. */
  label: string;
  trigger: (props: { ref: (el: HTMLButtonElement | null) => void; "aria-haspopup": "menu"; "aria-expanded": boolean; "aria-controls": string; onClick: () => void; onKeyDown: (e: React.KeyboardEvent) => void }) => ReactNode;
  align?: "start" | "end";
  /** Below the button (default) or above it (the sidebar's profile button at the bottom of the screen). */
  side?: "bottom" | "top";
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  const [buttonEl, setButtonEl] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<React.CSSProperties>({});

  const items = () => Array.from(document.getElementById(id)?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])') ?? []);

  const place = useCallback(() => {
    const rect = buttonEl?.getBoundingClientRect();
    if (!rect) return;
    const rtl = document.documentElement.dir === "rtl";
    const atRight = (align === "end") !== rtl;
    const vertical = side === "top" ? { bottom: document.documentElement.clientHeight - rect.top + 6 } : { top: rect.bottom + 6 };
    setStyle(atRight ? { ...vertical, right: document.documentElement.clientWidth - rect.right } : { ...vertical, left: rect.left });
  }, [align, side, buttonEl]);

  const close = useCallback(
    (focusButton = true) => {
      setOpen(false);
      if (focusButton) buttonEl?.focus();
    },
    [buttonEl],
  );

  const openMenu = (focus: "first" | "last" = "first") => {
    place();
    setOpen(true);
    requestAnimationFrame(() => {
      const list = items();
      (focus === "first" ? list[0] : list[list.length - 1])?.focus();
    });
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!document.getElementById(id)?.contains(target) && !buttonEl?.contains(target)) close(false);
    };
    const onResize = () => close(false);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("resize", onResize);
    };
  }, [open, close, id, buttonEl]);

  function onMenuKey(event: React.KeyboardEvent) {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") list[(index + 1) % list.length]?.focus();
    else if (event.key === "ArrowUp") list[(index - 1 + list.length) % list.length]?.focus();
    else if (event.key === "Home") list[0]?.focus();
    else if (event.key === "End") list[list.length - 1]?.focus();
    else if (event.key === "Escape") close();
    else if (event.key === "Tab") close(false);
    else return;
    if (event.key !== "Tab") event.preventDefault();
  }

  return (
    <>
      {trigger({
        ref: setButtonEl,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": id,
        onClick: () => (open ? close(false) : openMenu()),
        onKeyDown: (event) => {
          if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openMenu();
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            openMenu("last");
          }
        },
      })}
      {open &&
        createPortal(
          <CloseContext.Provider value={() => close(false)}>
            <div
              id={id}
              role="menu"
              aria-label={label}
              style={style}
              onKeyDown={onMenuKey}
              className={cx(
                "fixed z-(--z-dropdown) min-w-56 rounded-lg border border-border bg-surface-raised p-1.5 text-base text-fg shadow-md",
                className,
              )}
            >
              {children}
            </div>
          </CloseContext.Provider>,
          document.body,
        )}
    </>
  );
}

const itemClasses = (tone: "default" | "danger") =>
  cx(
    "flex min-h-10 w-full items-center gap-3 rounded-sm px-2.5 text-start outline-none transition-colors",
    "hover:bg-surface-muted focus:bg-surface-muted focus-visible:bg-surface-muted",
    tone === "danger" ? "text-danger-ink" : "text-fg",
  );

export function DropdownItem({
  href,
  onSelect,
  icon,
  tone = "default",
  checked,
  children,
}: {
  href?: string;
  onSelect?: () => void;
  icon?: ReactNode;
  tone?: "default" | "danger";
  /** Makes it one choice of several (menuitemradio), with a check on the chosen one. */
  checked?: boolean;
  children: ReactNode;
}) {
  const close = useContext(CloseContext);
  const content = (
    <>
      {icon && <span className="shrink-0 text-fg-subtle">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {checked && <Check aria-hidden="true" className="size-4 shrink-0 text-brand-ink" />}
    </>
  );
  if (href) {
    return (
      <Link role="menuitem" tabIndex={-1} href={href} className={itemClasses(tone)} onClick={close}>
        {content}
      </Link>
    );
  }
  return (
    <button
      role={checked === undefined ? "menuitem" : "menuitemradio"}
      aria-checked={checked}
      tabIndex={-1}
      type="button"
      className={itemClasses(tone)}
      onClick={() => {
        close();
        onSelect?.();
      }}
    >
      {content}
    </button>
  );
}

export function DropdownSeparator() {
  return <div role="separator" className="-mx-2 my-2 h-px bg-border" />;
}

/** A non-interactive heading or summary inside a menu (e.g. who is signed in). */
export function DropdownLabel({ children }: { children: ReactNode }) {
  return <div className="px-2.5 py-2 text-sm text-fg-muted">{children}</div>;
}
