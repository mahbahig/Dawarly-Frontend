"use client";

import { Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Messages } from "@/lib/i18n/messages/ar";
import { activeShop, type NavShop } from "./nav";

const DOT = { pending: "bg-accent-bright", verified: "bg-success", rejected: "bg-danger", suspended: "bg-danger" } as const;

/** The sidebar card for shop members: the shop being viewed and its verification (nShare's storage card). */
export function ShopContextCard({ t, shops, verification }: { t: Messages["shell"]; shops: NavShop[]; verification: Messages["auth"]["verification"] }) {
  const shop = activeShop(usePathname() ?? "/", shops);
  if (!shop) return null;
  return (
    <Link href={`/shop/${shop.id}`} className="block rounded-lg bg-shell-overlay p-4 text-shell-fg hover:bg-shell-hover">
      <span className="flex items-center gap-2.5 text-base font-semibold">
        <Store aria-hidden="true" className="size-5 shrink-0" />
        <span className="truncate">{shop.name}</span>
      </span>
      <span className="mt-1.5 flex items-center gap-2 text-xs text-shell-muted">
        <span aria-hidden="true" className={`size-2 rounded-full ${DOT[shop.verificationStatus]}`} />
        {t.context.verification}: {verification[shop.verificationStatus]}
      </span>
    </Link>
  );
}
