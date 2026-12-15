"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { saveLocale } from "@/components/i18n/LanguageSwitch";
import { ThemePicker } from "@/components/shell/ThemeMenu";
import { Button, Input, useToast } from "@/components/ui";
import { updateProfile } from "@/lib/account/api";
import { ApiError } from "@/lib/api/errors";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/ar";

const errorText = (t: Messages, cause: unknown) => (cause instanceof ApiError && t.errors[cause.code as keyof Messages["errors"]]) || t.errors.unknown;

/** Name (optional, up to 60 characters). The phone is shown, not edited: it is how the person signs in. */
export function ProfileDetailsForm({ t, displayName }: { t: Messages; displayName: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("displayName") ?? "").trim();
    if (value.length > 60) {
      setError(t.profile.nameError);
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await updateProfile({ displayName: value || null });
      toast({ tone: "success", title: t.profile.saved });
      router.refresh();
    } catch (cause) {
      toast({ tone: "danger", title: errorText(t, cause) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex max-w-md flex-col gap-4" aria-label={t.profile.personal}>
      <Input name="displayName" label={t.profile.name} hint={t.profile.nameHint} defaultValue={displayName ?? ""} maxLength={60} autoComplete="name" error={error} />
      <Button type="submit" loading={busy} loadingLabel={t.profile.saving} className="self-start">
        {t.profile.save}
      </Button>
    </form>
  );
}

/**
 * Language: saved to the account (it also picks the language of text
 * messages) and to this browser's cookie; the page reloads at the same URL in
 * the new language. Appearance: saved on this device.
 */
export function PreferencesForm({ t, locale }: { t: Messages; locale: Locale }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function choose(next: Locale) {
    if (next === locale || busy) return;
    setBusy(true);
    try {
      await updateProfile({ locale: next });
    } catch (cause) {
      toast({ tone: "danger", title: errorText(t, cause) });
      setBusy(false);
      return;
    }
    saveLocale(next);
    window.location.reload();
  }

  const languages: Array<{ value: Locale; label: string }> = [
    { value: "ar", label: "العربية" },
    { value: "en", label: "English" },
  ];

  return (
    <div className="flex max-w-md flex-col gap-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-fg">{t.profile.language}</legend>
        <p className="mb-1 text-sm text-fg-muted">{t.profile.languageHint}</p>
        <div className="grid grid-cols-2 gap-2">
          {languages.map((option) => (
            <button
              key={option.value}
              type="button"
              lang={option.value}
              aria-pressed={locale === option.value}
              disabled={busy}
              onClick={() => void choose(option.value)}
              className={
                "flex min-h-12 items-center justify-center rounded-lg border text-sm font-medium transition-colors disabled:opacity-60 " +
                (locale === option.value ? "border-brand bg-brand-soft text-brand-ink" : "border-border text-fg-muted hover:border-border-strong hover:text-fg")
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-1">
        <ThemePicker t={t.shell.theme} legend={t.shell.theme.label} />
        <p className="text-sm text-fg-muted">{t.profile.themeHint}</p>
      </div>
    </div>
  );
}
