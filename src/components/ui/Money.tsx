import { formatMoney, type Locale } from "@/lib/format";

/** Shows an API amount in piastres, in the display face. Amounts read left-to-right inside RTL text. */
export function Money({ piastres, locale }: { piastres: number; locale: Locale }) {
  return (
    <bdi dir="ltr" className="font-display whitespace-nowrap font-medium tabular-nums">
      {formatMoney(piastres, locale)}
    </bdi>
  );
}
