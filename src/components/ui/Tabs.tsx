import Link from "next/link";
import { cx } from "@/lib/cx";

export interface TabLink {
  href: string;
  label: string;
  active: boolean;
  count?: number | string;
}

/** Tabs that are links (each tab is a URL: shareable, works without JavaScript). */
export function LinkTabs({ tabs, label }: { tabs: TabLink[]; label: string }) {
  return (
    <nav aria-label={label} className="-mb-px flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cx(
            "inline-flex min-h-11 items-center gap-2 border-b-3 px-3 text-sm font-medium whitespace-nowrap transition-colors",
            tab.active ? "border-brand font-semibold text-fg" : "border-transparent text-fg-muted hover:border-border-strong hover:text-fg",
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className={cx("rounded-full px-1.5 text-xs tabular", tab.active ? "bg-brand font-semibold text-brand-fg" : "bg-surface-muted text-fg-muted")}>{tab.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
