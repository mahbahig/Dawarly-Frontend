import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx("rounded-md border border-border bg-surface p-4 shadow-sm", className)}
      {...rest}
    />
  );
}
