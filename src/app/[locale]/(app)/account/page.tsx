import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SignOutButtons } from "@/components/auth/SignOutButtons";
import { Card, Spinner } from "@/components/ui";
import { requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).auth.accountTitle } : {};
}

/** Needs a session. Static heading; the user's details stream in (they need the request's cookie). */
export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <>
      <h1 className="text-2xl font-bold">{t.auth.accountTitle}</h1>
      <Suspense fallback={<Spinner label={t.common.loading} />}>
        <AccountDetails locale={locale} t={t} />
      </Suspense>
    </>
  );
}

async function AccountDetails({ locale, t }: { locale: Locale; t: Messages }) {
  const user = await requireUser(locale, `/${locale}/account`);
  return (
    <Card className="flex max-w-md flex-col gap-6 p-5">
      <p>
        {t.auth.signedInAs}{" "}
        <span dir="ltr" className="font-medium" data-testid="account-phone">
          {user.phone}
        </span>
      </p>
      <SignOutButtons
        locale={locale}
        text={{
          signOut: t.auth.signOut,
          signOutEverywhere: t.auth.signOutEverywhere,
          signOutEverywhereHint: t.auth.signOutEverywhereHint,
          working: t.common.loading,
        }}
        errors={t.errors}
      />
    </Card>
  );
}
