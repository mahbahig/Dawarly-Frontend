import type { Locale } from "@/lib/format";
import { Badge, type BadgeTone } from "./Badge";

export type PartCondition = "new" | "used" | "refurbished";

const TONE: Record<PartCondition, BadgeTone> = {
  new: "success",
  used: "warning",
  refurbished: "info",
};

// F2 moves these strings into the message files.
const LABEL: Record<Locale, Record<PartCondition, string>> = {
  ar: { new: "جديد", used: "مستعمل", refurbished: "مجدد" },
  en: { new: "New", used: "Used", refurbished: "Refurbished" },
};

export function ConditionBadge({ condition, locale }: { condition: PartCondition; locale: Locale }) {
  return <Badge tone={TONE[condition]}>{LABEL[locale][condition]}</Badge>;
}
