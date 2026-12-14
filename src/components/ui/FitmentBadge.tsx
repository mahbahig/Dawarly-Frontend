import { Badge, type BadgeTone } from "./Badge";

/** Fitment confidence (0–100) as high / medium / low (ui-context: Part condition and status colours). */
export function confidenceLevel(confidence: number): "high" | "medium" | "low" {
  if (confidence >= 80) return "high";
  if (confidence >= 50) return "medium";
  return "low";
}

const CONFIDENCE_TONE: Record<"high" | "medium" | "low", BadgeTone> = { high: "success", medium: "warning", low: "neutral" };

export function ConfidenceBadge({ confidence, labels }: { confidence: number; labels: Record<"high" | "medium" | "low", string> }) {
  const level = confidenceLevel(confidence);
  return <Badge tone={CONFIDENCE_TONE[level]}>{labels[level]}</Badge>;
}

const FIT_TONE: Record<"exact" | "generation" | "check_engine", BadgeTone> = {
  exact: "success",
  generation: "success",
  check_engine: "warning",
};

/** How a search result fits the buyer's vehicle (Backend B10 `fit`). */
export function FitBadge({ fit, label }: { fit: "exact" | "generation" | "check_engine"; label: string }) {
  return <Badge tone={FIT_TONE[fit]}>{label}</Badge>;
}
