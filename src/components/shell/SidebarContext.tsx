import { Car, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { AdminStatus } from "@/lib/admin/server";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { vehicleTitle } from "@/lib/vehicles/names";
import { getGarage } from "@/lib/vehicles/server";
import type { NavShop } from "./nav";
import { ShopContextCard } from "./ShopContextCard";

const card = "block rounded-lg bg-shell-overlay p-4 text-shell-fg";

/**
 * The sidebar's footer card (nShare's storage card), from real data only:
 * shop members see their shop and its verification, admins their role and
 * two-step verification, buyers the vehicle their results are fitted to.
 */
export async function SidebarContext({ locale, t, shops, admin }: { locale: Locale; t: Messages; shops: NavShop[]; admin: AdminStatus | null }) {
  const c = t.shell.context;
  if (shops.length > 0) return <ShopContextCard t={t.shell} shops={shops} verification={t.auth.verification} />;
  if (admin) {
    return (
      <div className={card}>
        <span className="flex items-center gap-2.5 text-base font-semibold">
          <ShieldCheck aria-hidden="true" className="size-5 shrink-0" />
          {admin.role === "super_admin" ? t.shell.user.superAdmin : t.shell.user.admin}
        </span>
        <span className="mt-1.5 flex items-center gap-2 text-xs text-shell-muted">
          <span aria-hidden="true" className={`size-2 rounded-full ${admin.twoFactorEnabled ? "bg-success" : "bg-accent-bright"}`} />
          {admin.twoFactorEnabled ? c.twoFactorOn : c.twoFactorOff}
        </span>
      </div>
    );
  }
  const active = (await getGarage()).find((v) => v.isActive);
  return (
    <Link href="/garage" className={`${card} hover:bg-shell-hover`}>
      <span className="flex items-center gap-2.5 text-base font-semibold">
        <Car aria-hidden="true" className="size-5 shrink-0" />
        {c.vehicle}
      </span>
      <span className="mt-1.5 flex items-center justify-between gap-2 text-xs text-shell-muted">
        <span data-testid="active-vehicle" className="truncate">
          {active ? (active.nickname ?? vehicleTitle(locale, active)) : t.garage.noActive}
        </span>
        <span className="shrink-0 font-semibold text-accent-bright">{c.change}</span>
      </span>
    </Link>
  );
}
