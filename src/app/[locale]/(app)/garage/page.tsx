import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Badge, Card, EmptyState, Spinner } from "@/components/ui";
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
      <h1 className="text-2xl font-bold">{t.garage.title}</h1>
      <Suspense fallback={<Spinner label={t.common.loading} />}>
        <GarageList locale={locale} t={t} />
      </Suspense>
      <section aria-labelledby="add-vehicle" className="flex flex-col gap-3">
        <h2 id="add-vehicle" className="text-xl font-bold">
          {t.garage.addTitle}
        </h2>
        <Card className="max-w-xl p-5">
          <GarageAdd locale={locale} text={t.picker} confirmLabel={t.picker.confirm} addedLabel={t.garage.added} errors={t.errors} />
        </Card>
      </section>
    </>
  );
}

async function GarageList({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, `/${locale}/garage`);
  const vehicles = await getGarage();
  if (vehicles.length === 0) return <EmptyState title={t.garage.empty} description={t.garage.emptyHint} />;

  return (
    <ul aria-label={t.garage.title} className="grid gap-3 md:grid-cols-2">
      {vehicles.map((v) => {
        const title = v.nickname ?? vehicleTitle(locale, v);
        return (
          <li key={v.id} data-testid="garage-vehicle">
            <Card className="flex h-full flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-bold">{title}</p>
                  <p className="text-sm text-fg-muted">
                    {v.nickname ? `${vehicleTitle(locale, v)} · ` : ""}
                    {v.variant ? nameIn(locale, v.variant) : t.garage.engineUnknown}
                  </p>
                </div>
                {v.isActive && <Badge tone="success">{t.garage.active}</Badge>}
              </div>
              <VehicleActions id={v.id} name={title} nickname={v.nickname} isActive={v.isActive} text={t.garage} errors={t.errors} />
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
