import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Dispute } from "@/lib/disputes/schemas";
import { fillTemplate, formatDateTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { DisputeStatusBadge } from "./DisputeBadges";

/** A party's disputes, newest first: the problem, the order, who opened it, the status. */
export function DisputeList({ items, href, locale, t, viewer }: { items: Dispute[]; href: (d: Dispute) => string; locale: Locale; t: Messages; viewer: "buyer" | "shop" }) {
  const d = t.disputes;
  return (
    <ul className="-my-2 divide-y divide-border" aria-label={viewer === "buyer" ? d.title : d.shopTitle}>
      {items.map((item) => (
        <li key={item.id} data-testid="dispute-item" className="relative flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <Link href={href(item)} className="font-medium text-fg after:absolute after:inset-0 after:content-['']">
              {d.kinds[item.kind]}
            </Link>
            <p className="text-xs text-fg-muted">
              <span dir="ltr">{item.reference}</span> · {fillTemplate(d.orderLink, { ref: item.orderRef })}
              {viewer === "buyer" ? ` · ${item.shopName}` : ` · ${d.openedBy}: ${item.openedByYou ? d.by.you : d.by[item.party]}`} · {formatDateTime(item.updatedAt, locale)}
            </p>
          </div>
          <DisputeStatusBadge status={item.status} t={t} />
          <ChevronRight aria-hidden="true" className="flip-rtl size-4 text-fg-subtle" />
        </li>
      ))}
    </ul>
  );
}
