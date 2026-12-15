import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PreferencesForm, ProfileDetailsForm } from "@/components/account/ProfileForms";
import { VERIFICATION_TONE } from "@/components/shop/ShopFrame";
import { Avatar, Badge, PageHeader, Section, Skeleton } from "@/components/ui";
import { getMyOrganizations, requireUser } from "@/lib/auth/server";
import { fillTemplate, formatDateTime } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).profile.title } : {};
}

/** Profile: personal details, preferences and the shops the person belongs to. */
export default async function ProfilePage({ params }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="mx-auto flex w-full max-w-(--container-settings) flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.account} title={t.profile.title} description={t.profile.description} />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Profile locale={locale} t={t} />
      </Suspense>
    </div>
  );
}

async function Profile({ locale, t }: { locale: Locale; t: Messages }) {
  const user = await requireUser(locale, "/account");
  const shops = await getMyOrganizations();
  return (
    <>
      <Section title={t.profile.personal} description={t.profile.personalHint}>
        <div className="mb-6 flex items-center gap-4">
          <Avatar name={user.displayName} phone={user.phone} size="lg" />
          <div className="flex flex-col gap-0.5">
            <p className="text-lg font-semibold">{user.displayName ?? <bdi dir="ltr">{user.phone}</bdi>}</p>
            <p className="text-sm text-fg-muted">
              {t.profile.phone}:{" "}
              <bdi dir="ltr" className="font-medium text-fg" data-testid="account-phone">
                {user.phone}
              </bdi>
            </p>
            <p className="text-sm text-fg-muted">{fillTemplate(t.profile.memberSince, { date: formatDateTime(user.createdAt, locale) })}</p>
          </div>
        </div>
        <ProfileDetailsForm t={t} displayName={user.displayName} />
        <p className="mt-4 text-sm text-fg-muted">{t.profile.phoneHint}</p>
      </Section>

      <Section title={t.profile.preferences} description={t.profile.preferencesHint}>
        <PreferencesForm t={t} locale={locale} />
      </Section>

      <Section title={t.profile.shops} description={t.profile.shopsHint}>
        {shops.length === 0 ? (
          <p className="text-fg-muted">{t.profile.noShops}</p>
        ) : (
          <ul className="divide-y divide-border">
            {shops.map((shop) => (
              <li key={shop.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{shop.name}</span>
                  <Badge>{t.auth.roles[shop.role]}</Badge>
                  <Badge tone={VERIFICATION_TONE[shop.verificationStatus]} dot>
                    {t.auth.verification[shop.verificationStatus]}
                  </Badge>
                </div>
                <Link href={`/shop/${shop.id}`} className="text-sm font-medium text-brand-ink hover:underline">
                  {t.profile.openShop}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
