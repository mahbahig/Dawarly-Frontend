import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

/**
 * A plain, accessible data table in a bordered, scrollable frame. On phones,
 * pages show the same rows as cards instead (pass `mobile`): wide tables are
 * not forced onto small screens.
 */
export function DataTable({ caption, children, mobile, className }: { caption: string; children: ReactNode; mobile?: ReactNode; className?: string }) {
  return (
    <>
      <div className={cx("overflow-x-auto rounded-lg border border-border bg-surface", mobile ? "hidden md:block" : undefined, className)}>
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          {children}
        </table>
      </div>
      {mobile && <div className="md:hidden">{mobile}</div>}
    </>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-border bg-surface-subtle text-xs font-medium text-fg-muted">{children}</thead>;
}

export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  // Start-aligned unless the column says otherwise (numbers: text-end).
  const aligned = /\btext-(start|end|center)\b/.test(className ?? "");
  return <th scope="col" className={cx("h-10 px-4 font-semibold whitespace-nowrap", aligned ? undefined : "text-start", className)} {...rest} />;
}

export function Tr({ className, ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cx("h-(--row-height) border-b border-border last:border-b-0 transition-colors hover:bg-surface-subtle", className)} {...rest} />;
}

export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cx("px-4 py-2.5 align-middle", className)} {...rest} />;
}
