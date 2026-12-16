import { Badge, type BadgeTone } from "@/components/ui";
import type { ShopStatus } from "@/lib/admin/ops";

const TONE: Record<ShopStatus, BadgeTone> = { pending: "warning", verified: "success", rejected: "neutral", suspended: "danger" };

export function ShopStatusBadge({ status, label }: { status: ShopStatus; label: string }) {
  return (
    <Badge tone={TONE[status]} dot>
      {label}
    </Badge>
  );
}
