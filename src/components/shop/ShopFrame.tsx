import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui";
import type { MyOrganization } from "@/lib/auth/schemas";
import { getMyOrganizations, requireUser } from "@/lib/auth/server";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { cx } from "@/lib/cx";

export const VERIFICATION_TONE = { pending: "warning", verified: "success", rejected: "danger", suspended: "danger" } as const;

export type ShopSection = "overview" | "offers" | "imports" | "staff";

/**
 * Checks the session and the membership, then frames a shop page: shop name,
 * verification, a switcher for people in several shops, and the section links.
 * Another shop's pages are "not found" (spec F8); the API refuses them too.
 */
export async function shopContext(locale: Locale, orgId: string, path: string): Promise<{ shop: MyOrganization; shops: MyOrganization[] }> {
  await requireUser(locale, path);
  const shops = await getMyOrganizations();
  const shop = shops.find((s) => s.id === orgId);
  if (!shop) notFound();
  return { shop, shops };
}

export function ShopFrame({
  t,
  shop,
  shops,
  section,
  children,
}: {
  t: Messages;
  shop: MyOrganization;
  shops: MyOrganization[];
  section: ShopSection;
  children: ReactNode;
}) {
  const links: Array<{ key: ShopSection; href: string; label: string }> = [
    { key: "overview", href: `/shop/${shop.id}`, label: t.shop.nav.overview },
    { key: "offers", href: `/shop/${shop.id}/offers`, label: t.shop.nav.offers },
    { key: "imports", href: `/shop/${shop.id}/imports`, label: t.imports.navLabel },
    // Staff without members.read would only find a not-found page there.
    ...(shop.permissions.includes("members.read") ? [{ key: "staff" as const, href: `/shop/${shop.id}/staff`, label: t.staff.navLabel }] : []),
  ];
  return (
    <div className="grid gap-6 md:grid-cols-[13rem_1fr]">
      <aside className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-lg font-bold" data-testid="shop-name">
            {shop.name}
          </p>
          <p className="flex flex-wrap gap-1">
            <Badge>{t.auth.roles[shop.role]}</Badge>
            <Badge tone={VERIFICATION_TONE[shop.verificationStatus]}>{t.auth.verification[shop.verificationStatus]}</Badge>
          </p>
        </div>
        {shops.length > 1 && (
          <nav aria-label={t.shop.switchShop} className="flex flex-col gap-1 text-sm">
            <p className="font-medium text-fg-muted">{t.shop.switchShop}</p>
            {shops.map((s) => (
              <Link key={s.id} href={`/shop/${s.id}`} aria-current={s.id === shop.id ? "page" : undefined} className={cx("nav-link", s.id === shop.id && "font-bold")}>
                {s.name}
              </Link>
            ))}
          </nav>
        )}
        <nav aria-label={shop.name} className="flex flex-row flex-wrap gap-1 md:flex-col">
          {links.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              aria-current={link.key === section ? "page" : undefined}
              className={cx("nav-link", link.key === section && "bg-surface-muted font-bold")}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </div>
  );
}
