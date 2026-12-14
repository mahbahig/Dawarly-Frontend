import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CartView } from "@/components/orders/CartView";
import { PageHeader, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getCart } from "@/lib/orders/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).cart.title } : {};
}

/** The cart (F7): items grouped by shop, with the API's totals. */
export default async function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <PageHeader eyebrow={t.shell.groups.shopping} title={t.cart.title} description={t.cart.intro} />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <CartContent locale={locale} t={t} />
      </Suspense>
    </>
  );
}

async function CartContent({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, "/cart");
  return <CartView locale={locale} t={t} initial={await getCart()} />;
}
