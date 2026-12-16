import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui";
import type { MyOrganization } from "@/lib/auth/schemas";
import { getMyOrganizations, requireUser } from "@/lib/auth/server";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";

export const VERIFICATION_TONE = { pending: "warning", verified: "success", rejected: "danger", suspended: "danger" } as const;

export type ShopSection = "overview" | "orders" | "disputes" | "offers" | "imports" | "exports" | "staff";

/**
 * Checks the session and the membership for a shop page. Another shop's pages
 * are "not found" (spec F8); the API refuses them too.
 */
export async function shopContext(locale: Locale, orgId: string, path: string): Promise<{ shop: MyOrganization; shops: MyOrganization[] }> {
  await requireUser(locale, path);
  const shops = await getMyOrganizations();
  const shop = shops.find((s) => s.id === orgId);
  if (!shop) notFound();
  return { shop, shops };
}

/**
 * The shop's context above its pages: name, your role and its verification.
 * Navigation between the shop's sections lives in the app sidebar.
 */
export function ShopFrame({ t, shop, children, bare = false }: { t: Messages; shop: MyOrganization; shops?: MyOrganization[]; section?: ShopSection; children: ReactNode; bare?: boolean }) {
  // The overview's dashboard banner names the shop itself (`bare`).
  if (bare) return <div className="flex flex-col gap-8">{children}</div>;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
        <span className="font-semibold text-fg" data-testid="shop-name">
          {shop.name}
        </span>
        <Badge>{t.auth.roles[shop.role]}</Badge>
        <Badge tone={VERIFICATION_TONE[shop.verificationStatus]} dot>
          {t.auth.verification[shop.verificationStatus]}
        </Badge>
      </div>
      {children}
    </div>
  );
}
