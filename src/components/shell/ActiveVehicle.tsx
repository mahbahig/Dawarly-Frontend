import { Car } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";
import { vehicleTitle } from "@/lib/vehicles/names";
import { getCurrentUser } from "@/lib/auth/server";
import { getGarage } from "@/lib/vehicles/server";

/** The vehicle search results are fitted to, linking to the garage to change it. Streams in (needs the session). */
export async function ActiveVehicle({ locale, t }: { locale: Locale; t: Messages }) {
  if (!(await getCurrentUser())) return null;
  const active = (await getGarage()).find((v) => v.isActive);
  return (
    <Link
      href="/garage"
      className="inline-flex min-h-10 max-w-28 items-center gap-2 rounded-md border border-border px-2.5 text-sm hover:border-border-strong hover:bg-surface-muted sm:max-w-56 sm:px-3"
    >
      <Car aria-hidden="true" className="size-4 shrink-0 text-fg-subtle" />
      <span className="sr-only">{t.garage.active}: </span>
      <span data-testid="active-vehicle" className="truncate font-medium text-fg">
        {active ? (active.nickname ?? vehicleTitle(locale, active)) : t.garage.noActive}
      </span>
    </Link>
  );
}
