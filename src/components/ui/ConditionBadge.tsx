import { Badge, type BadgeTone } from "./Badge";

export type PartCondition = "new" | "used" | "refurbished";

const TONE: Record<PartCondition, BadgeTone> = {
  new: "success",
  used: "warning",
  refurbished: "info",
};

/** `label` comes from the dictionary: `t.condition[condition]`. */
export function ConditionBadge({ condition, label }: { condition: PartCondition; label: string }) {
  return <Badge tone={TONE[condition]}>{label}</Badge>;
}
