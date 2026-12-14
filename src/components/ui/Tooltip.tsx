"use client";

import { cloneElement, useCallback, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type TooltipSide = "top" | "bottom" | "end";

interface Position {
  top: number;
  left: number;
  transform: string;
}

/**
 * A short explanation on hover and keyboard focus (WAI-ARIA tooltip pattern):
 * the trigger is described by the tooltip, Escape hides it, and it never holds
 * anything interactive. Rendered in a layer above dialogs, positioned for the
 * page direction ("end" is the reading end: right in English, left in Arabic).
 * Its text comes from the message files, so it follows the language.
 *
 * Touch screens have no hover: anything a tooltip explains must also be
 * reachable another way (a visible label, or the mobile drawer with labels).
 */
export function Tooltip({
  content,
  children,
  side = "top",
  delay = 350,
  disabled = false,
  block = false,
}: {
  content: ReactNode;
  children: ReactElement<{ "aria-describedby"?: string }>;
  side?: TooltipSide;
  delay?: number;
  disabled?: boolean;
  /** Full width (navigation items), instead of hugging the child. */
  block?: boolean;
}) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [position, setPosition] = useState<Position | null>(null);

  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    setPosition(null);
  }, []);

  const show = useCallback(
    (wait: number) => {
      if (disabled) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const rect = anchor.current?.getBoundingClientRect();
        if (!rect) return;
        const rtl = document.documentElement.dir === "rtl";
        const gap = 8;
        if (side === "end") {
          setPosition(
            rtl
              ? { top: rect.top + rect.height / 2, left: rect.left - gap, transform: "translate(-100%, -50%)" }
              : { top: rect.top + rect.height / 2, left: rect.right + gap, transform: "translate(0, -50%)" },
          );
        } else if (side === "bottom") {
          setPosition({ top: rect.bottom + gap, left: rect.left + rect.width / 2, transform: "translate(-50%, 0)" });
        } else {
          setPosition({ top: rect.top - gap, left: rect.left + rect.width / 2, transform: "translate(-50%, -100%)" });
        }
      }, wait);
    },
    [disabled, side],
  );

  useEffect(() => {
    if (!position) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && hide();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, true);
    };
  }, [position, hide]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <span
      ref={anchor}
      className={block ? "grid" : "inline-flex"}
      onPointerEnter={(event) => event.pointerType === "mouse" && show(delay)}
      onPointerLeave={hide}
      onFocus={() => show(0)}
      onBlur={hide}
    >
      {cloneElement(children, { "aria-describedby": disabled ? undefined : id })}
      {!disabled &&
        (position && typeof document !== "undefined" ? (
          createPortal(
            <span
              id={id}
              role="tooltip"
              style={{ top: position.top, left: position.left, transform: position.transform }}
              className="pointer-events-none fixed z-(--z-tooltip) max-w-64 animate-fade-in rounded-md bg-fg px-2.5 py-1.5 text-xs font-medium text-bg shadow-md"
            >
              {content}
            </span>,
            document.body,
          )
        ) : (
          // Kept in the DOM (hidden) so aria-describedby always points at the text.
          <span id={id} hidden>
            {content}
          </span>
        ))}
    </span>
  );
}
