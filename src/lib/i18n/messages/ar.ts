/**
 * Arabic messages: the source of truth for keys. `en.ts` must have exactly the
 * same keys (enforced by its type and by messages.test.ts).
 */
export const ar = {
  meta: {
    title: "دورلي | قطع غيار السيارات والموتوسيكلات",
    description:
      "ابحث عن قطع غيار السيارات والموتوسيكلات في الإسكندرية واطلبها من محلات موثوقة، والدفع عند الاستلام.",
  },
  common: {
    brand: "دورلي",
    loading: "جارٍ التحميل",
    comingSoon: "قريباً",
    backHome: "العودة للرئيسية",
    skipToContent: "تخطَّ إلى المحتوى",
  },
  language: {
    switchTo: "English",
    switchLabel: "Switch to English",
  },
  home: {
    title: "دورلي",
    tagline: "قطع غيار السيارات والموتوسيكلات من محلات موثوقة في الإسكندرية.",
  },
  notFound: {
    title: "الصفحة غير موجودة",
    description: "ربما تم نقل هذه الصفحة أو أن الرابط غير صحيح.",
  },
  condition: {
    new: "جديد",
    used: "مستعمل",
    refurbished: "مجدد",
  },
  errors: {
    VALIDATION_FAILED: "البيانات غير صحيحة. راجع الحقول المحددة.",
    BAD_REQUEST: "تعذّر تنفيذ الطلب.",
    UNAUTHENTICATED: "سجّل الدخول للمتابعة.",
    FORBIDDEN: "ليست لديك صلاحية للقيام بذلك.",
    NOT_FOUND: "غير موجود.",
    CONFLICT: "تعارض الطلب مع البيانات الحالية.",
    PAYLOAD_TOO_LARGE: "الطلب كبير جداً.",
    RATE_LIMITED: "محاولات كثيرة. حاول مرة أخرى بعد قليل.",
    SERVICE_UNAVAILABLE: "الخدمة غير متاحة مؤقتاً.",
    INTERNAL_ERROR: "حدث خطأ. حاول مرة أخرى.",
    NETWORK_ERROR: "تعذّر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.",
    INVALID_RESPONSE: "حدث خطأ غير متوقع. حاول مرة أخرى.",
    unknown: "حدث خطأ. حاول مرة أخرى.",
    reference: "رقم المرجع",
  },
};

type DeepStrings<T> = { [K in keyof T]: T[K] extends string ? string : DeepStrings<T[K]> };

export type Messages = DeepStrings<typeof ar>;
