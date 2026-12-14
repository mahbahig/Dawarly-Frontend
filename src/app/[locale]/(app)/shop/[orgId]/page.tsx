import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Alert, Card, Spinner } from "@/components/ui";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).shop.overview } : {};
}

/** A shop's dashboard home (F8): verification and where to go next. */
export default async function ShopOverviewPage({ params }: PageProps<"/[locale]/shop/[orgId]">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <Overview locale={locale} t={t} params={params} />
    </Suspense>
  );
}

const TONE = { pending: "warning", verified: "success", rejected: "danger", suspended: "danger" } as const;

async function Overview({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]">["params"] }) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}`);
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="overview">
      <h1 className="text-2xl font-bold">{t.shop.overview}</h1>
      <section aria-labelledby="verification" className="flex flex-col gap-2">
        <h2 id="verification" className="text-xl font-bold">
          {t.shop.verificationTitle}
        </h2>
        <Alert tone={TONE[shop.verificationStatus]} title={t.auth.verification[shop.verificationStatus]}>
          {t.shop.verificationHelp[shop.verificationStatus]}
        </Alert>
      </section>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-bold">{t.shop.offers.title}</p>
        <Link href={`/shop/${shop.id}/offers`} className="font-medium text-brand underline">
          {t.shop.nav.offers}
        </Link>
      </Card>
    </ShopFrame>
  );
}
