import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { ImportSourceForm } from "@/components/shop/ImportSourceForm";
import { ShopFrame, shopContext } from "@/components/shop/ShopFrame";
import { Spinner } from "@/components/ui";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { can, getBranches } from "@/lib/shop/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  return isLocale(locale) ? { title: (await getDictionary(locale)).imports.newTitle } : {};
}

/** A new import source (F8). Not found for people without offers.write; the API refuses them too. */
export default async function NewImportPage({ params }: PageProps<"/[locale]/shop/[orgId]/imports/new">) {
  const locale = await rootLocale();
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <NewImport locale={locale} t={t} params={params} />
    </Suspense>
  );
}

async function NewImport({ locale, t, params }: { locale: Locale; t: Messages; params: PageProps<"/[locale]/shop/[orgId]/imports/new">["params"] }) {
  const { orgId } = await params;
  const { shop, shops } = await shopContext(locale, orgId, `/shop/${orgId}/imports/new`);
  if (!can(shop, "offers.write")) notFound();
  return (
    <ShopFrame t={t} shop={shop} shops={shops} section="imports">
      <h1 className="text-3xl font-extrabold">{t.imports.newTitle}</h1>
      <ImportSourceForm locale={locale} t={t} orgId={orgId} branches={await getBranches(orgId)} />
    </ShopFrame>
  );
}
