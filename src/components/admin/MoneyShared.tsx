import { LinkTabs } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";

export type MoneyTab = "approvals" | "balances" | "history" | "reconciliation";
const HREF: Record<MoneyTab, string> = {
  approvals: "/admin/money",
  balances: "/admin/money/balances",
  history: "/admin/money/history",
  reconciliation: "/admin/money/reconciliation",
};

/** The four money views as link tabs (each is its own URL). */
export function MoneyTabs({ active, t, pending }: { active: MoneyTab; t: Messages["adminMoney"]; pending?: number }) {
  return (
    <LinkTabs
      label={t.title}
      tabs={(Object.keys(HREF) as MoneyTab[]).map((tab) => ({ href: HREF[tab], label: t.tabs[tab], active: tab === active, count: tab === "approvals" && pending ? pending : undefined }))}
    />
  );
}

/** Who an amount belongs to: the name (or "no name yet") and the phone, read left to right. */
export function Owner({ name, phone, t }: { name: string | null; phone: string | null; t: Messages["adminMoney"] }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate font-medium">{name ?? t.noName}</span>
      {phone && (
        <span dir="ltr" className="text-start text-sm text-fg-muted">
          {phone}
        </span>
      )}
    </span>
  );
}
