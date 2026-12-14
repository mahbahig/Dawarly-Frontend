import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Car } from "lucide-react";
import { Badge, EmptyState, PageHeader, Section, Skeleton } from "@/components/ui";
import { GarageAdd } from "@/components/vehicles/GarageAdd";
import { VehicleActions } from "@/components/vehicles/VehicleActions";
import { requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { nameIn, vehicleTitle } from "@/lib/vehicles/names";
import { getGarage } from "@/lib/vehicles/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/garage">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).garage.title } : {};
}

/** My garage (F5): saved vehicles and the picker to add one. */
export default async function GaragePage({ params }: PageProps<"/[locale]/garage">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <PageHeader eyebrow={t.shell.groups.shopping} title={t.garage.title} description={t.garage.intro} />
      <Suspense fallback={<Skeleton className="h-40" />}>
        <GarageList locale={locale} t={t} />
      </Suspense>
      <Section title={t.garage.addTitle} className="max-w-xl">
        <GarageAdd locale={locale} text={t.picker} confirmLabel={t.picker.confirm} addedLabel={t.garage.added} errors={t.errors} />
      </Section>
    </>
  );
}

async function GarageList({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, `/garage`);
  const vehicles = await getGarage();
  if (vehicles.length === 0) return <EmptyState icon={<Car className="size-5" />} title={t.garage.empty} description={t.garage.emptyHint} />;

  return (
    <ul aria-label={t.garage.title} className="grid gap-3 md:grid-cols-2">
      {vehicles.map((v) => {
        const title = v.nickname ?? vehicleTitle(locale, v);
        return (
          <li key={v.id} data-testid="garage-vehicle">
            <div className={`flex h-full flex-col gap-4 rounded-xl border bg-surface p-4 shadow-xs ${v.isActive ? "border-brand/40 ring-1 ring-brand/20" : "border-border"}`}>
              <div className="flex items-start justify-between gap-3">
                <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Car className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-semibold">{title}</p>
                  <p className="text-sm text-fg-muted">
                    {v.nickname ? `${vehicleTitle(locale, v)} · ` : ""}
                    {v.variant ? nameIn(locale, v.variant) : t.garage.engineUnknown}
                  </p>
                </div>
                {v.isActive && <Badge tone="success">{t.garage.active}</Badge>}
              </div>
              <VehicleActions id={v.id} name={title} nickname={v.nickname} isActive={v.isActive} text={t.garage} errors={t.errors} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
