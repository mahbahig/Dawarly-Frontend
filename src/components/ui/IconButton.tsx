"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Tooltip, type TooltipSide } from "./Tooltip";

/**
 * A button that shows only an icon. `label` is its accessible name; `hint`
 * (optional) explains what it does, shown as a tooltip (never just the label again).
 */
export function IconButton({
  label,
  hint,
  icon,
  tooltipSide = "bottom",
  size = "md",
  className,
  type = "button",
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  label: string;
  hint?: ReactNode;
  icon: ReactNode;
  tooltipSide?: TooltipSide;
  size?: "sm" | "md";
}) {
  const button = (
    <button
      type={type}
      aria-label={label}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors duration-(--duration-fast)",
        "hover:bg-surface-muted hover:text-fg disabled:pointer-events-none disabled:opacity-55",
        size === "sm" ? "size-11 pointer-fine:size-9" : "size-11 pointer-fine:size-10",
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
  return <Tooltip content={hint ?? label} side={tooltipSide}>{button}</Tooltip>;
}
