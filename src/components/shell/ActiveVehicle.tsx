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
      className="inline-flex h-8 max-w-48 shrink-0 items-center gap-2 rounded-full bg-shell px-3 text-sm text-shell-fg hover:bg-shell-track sm:max-w-64"
    >
      <Car aria-hidden="true" className="size-4 shrink-0 text-accent-bright" />
      <span className="sr-only">{t.garage.active}: </span>
      <span data-testid="active-vehicle" className="truncate font-medium">
        {active ? (active.nickname ?? vehicleTitle(locale, active)) : t.garage.noActive}
      </span>
    </Link>
  );
}
