import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChangePasswordForm, SessionList } from "@/components/account/SecurityForms";
import { SignOutButtons } from "@/components/auth/SignOutButtons";
import { PageHeader, Section, Skeleton } from "@/components/ui";
import { getSessions } from "@/lib/account/server";
import { requireUser } from "@/lib/auth/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/security">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: (await getDictionary(locale)).security.title } : {};
}

/** Security: password, the devices signed in (real sessions from the API), signing out. */
export default async function SecurityPage({ params }: PageProps<"/[locale]/account/security">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getDictionary(locale);
  return (
    <div className="mx-auto flex w-full max-w-(--container-settings) flex-col gap-6">
      <PageHeader eyebrow={t.shell.groups.account}
        title={t.security.title}
        description={t.security.description}
        breadcrumbs={[{ label: t.profile.title, href: "/account" }, { label: t.security.title }]}
        breadcrumbsLabel={t.shell.breadcrumbs}
      />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Security locale={locale} t={t} />
      </Suspense>
    </div>
  );
}

async function Security({ locale, t }: { locale: Locale; t: Messages }) {
  await requireUser(locale, "/account/security");
  const sessions = await getSessions();
  return (
    <>
      <Section title={t.security.password} description={t.security.passwordHint}>
        <ChangePasswordForm t={t} />
        <p className="mt-4 text-sm text-fg-muted">
          {t.security.forgot}{" "}
          <Link href="/login" className="font-medium text-brand-ink hover:underline">
            {t.security.resetLink}
          </Link>
        </p>
      </Section>
      <Section title={t.security.sessions} description={t.security.sessionsHint}>
        <SessionList t={t} locale={locale} sessions={sessions} />
      </Section>
      <Section title={t.security.signOutTitle} description={t.security.signOutHint}>
        <SignOutButtons
          locale={locale}
          text={{ signOut: t.auth.signOut, signOutEverywhere: t.auth.signOutEverywhere, signOutEverywhereHint: t.auth.signOutEverywhereHint, working: t.common.loading }}
          errors={t.errors}
        />
      </Section>
    </>
  );
}
