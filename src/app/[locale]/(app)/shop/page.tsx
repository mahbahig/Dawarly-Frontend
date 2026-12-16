import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Badge, Card, EmptyState, Spinner } from "@/components/ui";
import { getMyOrganizations, requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata({ params }: PageProps<"/[locale]/shop">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).auth.shopTitle } : {};
}

/** Shop area entry: the shops this person belongs to, each opening its dashboard (F8). */
export default async function ShopPage({ params }: PageProps<"/[locale]/shop">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <h1 className="text-3xl font-bold">{t.auth.shopTitle}</h1>
      <Suspense fallback={<Spinner label={t.common.loading} />}>
        <ShopHome locale={locale} t={t} />
      </Suspense>
    </>
  );
}

const VERIFICATION_TONE = { pending: "warning", verified: "success", rejected: "danger", suspended: "danger" } as const;

async function ShopHome({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, `/shop`);
  const shops = await getMyOrganizations();

  if (shops.length === 0) {
    return (
      <EmptyState
        title={t.auth.noShopTitle}
        description={t.auth.noShopBody}
        action={
          <Link href="/#shops" className="btn-primary inline-flex min-h-11 items-center rounded-md bg-brand px-4 font-medium text-brand-fg hover:bg-brand-hover">
            {t.auth.registerShop}
          </Link>
        }
      />
    );
  }

  return (
    <section aria-labelledby="your-shops" className="flex flex-col gap-3">
      <h2 id="your-shops" className="text-lg font-semibold">
        {t.auth.yourShops}
      </h2>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {shops.map((shop) => (
          <li key={shop.id}>
            <Card className="flex flex-col gap-2 p-4">
              <p className="text-lg font-semibold">{shop.name}</p>
              <div className="flex flex-wrap gap-2">
                <Badge>{t.auth.roles[shop.role]}</Badge>
                <Badge tone={VERIFICATION_TONE[shop.verificationStatus]}>{t.auth.verification[shop.verificationStatus]}</Badge>
              </div>
              <Link href={`/shop/${shop.id}`} className="self-start font-medium text-brand-ink underline">
                {t.shop.open}
              </Link>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
