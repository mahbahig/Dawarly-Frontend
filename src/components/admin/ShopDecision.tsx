"use client";

import { DecisionButton } from "@/components/admin/DecisionButton";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages/ar";
import { SHOP_MOVES, setShopStatus, type ShopStatus } from "@/lib/admin/ops";

/** The moves the API allows from this status, each with what it does. */
export function ShopDecision({ shop, t, errors, close }: { shop: { id: string; name: string; status: ShopStatus }; t: Messages["adminOps"]; errors: Messages["errors"]; close: string }) {
  const s = t.shops;
  const moves = SHOP_MOVES[shop.status];
  if (moves.length === 0) return <p className="text-fg-muted">{s.detail.noMoves}</p>;
  return (
    <div className="flex flex-wrap gap-2" data-testid="shop-decision">
      {moves.map((to) => {
        const a = s.actions[to];
        const label = to === "verified" && shop.status === "suspended" ? s.actions.verified.reinstate : a.button;
        const name = { name: shop.name };
        return (
          <DecisionButton
            key={to}
            label={label}
            size="md"
            variant={to === "verified" ? "primary" : to === "suspended" ? "danger" : "secondary"}
            title={fillTemplate(a.title, name)}
            effects={a.effects}
            confirmLabel={label}
            tone={to === "verified" ? "primary" : "danger"}
            reason={to !== "verified"}
            done={fillTemplate(a.done, name)}
            action={(reason) => setShopStatus(shop.id, to, reason)}
            t={t}
            errors={errors}
            close={close}
          />
        );
      })}
    </div>
  );
}
