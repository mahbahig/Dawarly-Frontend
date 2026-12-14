import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/orders/CheckoutForm";
import { EmptyState, Spinner } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";
import { getCart } from "@/lib/orders/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).checkout.title } : {};
}

/** Checkout (F7): delivery details, the API's totals, cash on delivery. */
export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <h1 className="text-2xl font-bold">{t.checkout.title}</h1>
      <Suspense fallback={<Spinner label={t.common.loading} />}>
        <CheckoutContent locale={locale} t={t} />
      </Suspense>
    </>
  );
}

async function CheckoutContent({ locale, t }: { locale: Locale; t: Messages }) {
  const user = await requireUser(locale, "/checkout");
  const cart = await getCart();
  if (cart.items.length === 0) {
    return (
      <EmptyState
        title={t.cart.empty}
        description={t.cart.emptyHint}
        action={
          <Link href="/search" className="font-medium text-brand underline">
            {t.cart.browse}
          </Link>
        }
      />
    );
  }
  // The account phone in the local form people type (+2010… → 010…).
  const defaultPhone = user.phone.startsWith("+20") ? `0${user.phone.slice(3)}` : user.phone;
  return (
    <>
      {!cart.canCheckout && (
        <p className="text-danger">
          {t.cart.needsAttention}{" "}
          <Link href="/cart" className="font-medium underline">
            {t.checkout.backToCart}
          </Link>
        </p>
      )}
      <CheckoutForm locale={locale} t={t} cart={cart} defaultPhone={defaultPhone} />
    </>
  );
}
