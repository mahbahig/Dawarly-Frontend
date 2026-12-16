import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConditionBadge,
  EmptyState,
  Input,
  Money,
  Skeleton,
} from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Messages } from "@/lib/i18n/messages/ar";

export const metadata: Metadata = {
  title: "UI gallery",
  robots: { index: false, follow: false },
};

const TEXT: Record<Locale, Record<string, string>> = {
  ar: {
    heading: "معرض المكونات (عربي)",
    primary: "أضف إلى السلة",
    secondary: "عرض التفاصيل",
    ghost: "إلغاء",
    danger: "حذف",
    loading: "جارٍ التحميل",
    phone: "رقم الموبايل",
    phoneHint: "مثال: 01012345678",
    phoneError: "رقم الموبايل غير صحيح",
    partName: "اسم القطعة",
    cardTitle: "فلتر زيت تويوتا كورولا 2015",
    empty: "لا توجد نتائج",
    emptyHint: "جرّب اسماً آخر للقطعة أو اطلبها من المحلات.",
    alertTitle: "في انتظار تأكيد المحل",
    alertBody: "سنرسل لك رسالة عندما يؤكد المحل توفر القطعة.",
    errorTitle: "حدث خطأ",
  },
  en: {
    heading: "Component gallery (English)",
    primary: "Add to cart",
    secondary: "View details",
    ghost: "Cancel",
    danger: "Delete",
    loading: "Loading",
    phone: "Mobile number",
    phoneHint: "Example: 01012345678",
    phoneError: "This mobile number is not valid",
    partName: "Part name",
    cardTitle: "Oil filter, Toyota Corolla 2015",
    empty: "No results",
    emptyHint: "Try another part name or request it from shops.",
    alertTitle: "Waiting for the shop to confirm",
    alertBody: "We will message you when the shop confirms the part is available.",
    errorTitle: "Something went wrong",
  },
};

function Gallery({ locale, messages }: { locale: Locale; messages: Messages }) {
  const t = TEXT[locale];
  return (
    <section
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      aria-labelledby={`gallery-${locale}`}
      data-testid={`gallery-${locale}`}
      className="flex flex-col gap-6 rounded-lg border border-border bg-surface p-4 md:p-6"
    >
      <h2 id={`gallery-${locale}`} className="text-2xl font-semibold">
        {t.heading}
      </h2>

      <div className="flex flex-wrap gap-3">
        <Button>{t.primary}</Button>
        <Button variant="secondary">{t.secondary}</Button>
        <Button variant="ghost">{t.ghost}</Button>
        <Button variant="danger">{t.danger}</Button>
        <Button loading loadingLabel={t.loading}>
          {t.primary}
        </Button>
        <Button disabled>{t.primary}</Button>
        <Button size="sm">{t.secondary}</Button>
        <Button size="lg">{t.primary}</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input label={t.partName} name={`part-${locale}`} />
        <Input label={t.phone} hint={t.phoneHint} type="tel" inputMode="numeric" required name={`phone-${locale}`} />
        <Input label={t.phone} error={t.phoneError} type="tel" name={`phone-error-${locale}`} />
      </div>

      <Card className="flex flex-col gap-2">
        <p className="text-lg font-medium">{t.cardTitle}</p>
        <div className="flex flex-wrap items-center gap-2">
          <ConditionBadge condition="new" label={messages.condition.new} />
          <ConditionBadge condition="used" label={messages.condition.used} />
          <ConditionBadge condition="refurbished" label={messages.condition.refurbished} />
          <Badge tone="brand">OEM 90915-YZZE1</Badge>
        </div>
        <p>
          <Money piastres={45000} locale={locale} /> · <Money piastres={12550} locale={locale} />
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Alert title={t.alertTitle}>{t.alertBody}</Alert>
        <Alert tone="danger" title={t.errorTitle} />
      </div>

      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-3/4" />
      </div>

      <EmptyState title={t.empty} description={t.emptyHint} action={<Button variant="secondary">{t.secondary}</Button>} />
    </section>
  );
}

/** Dev-only page showing every primitive in Arabic and English. */
export default async function UiGalleryPage() {
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_UI_GALLERY !== "true") {
    notFound();
  }
  return (
    <main id="main" className="mx-auto flex w-full max-w-(--container-max) flex-col gap-8 px-4 py-8">
      <h1 className="text-3xl font-bold">Dawarly UI</h1>
      <Gallery locale="ar" messages={await getDictionary("ar")} />
      <Gallery locale="en" messages={await getDictionary("en")} />
    </main>
  );
}
