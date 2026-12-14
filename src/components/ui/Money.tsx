import { formatMoney, type Locale } from "@/lib/format";

/** Shows an API amount in piastres. Amounts read left-to-right inside RTL text. */
export function Money({ piastres, locale }: { piastres: number; locale: Locale }) {
  return (
    <bdi dir="ltr" className="whitespace-nowrap font-medium tabular-nums">
      {formatMoney(piastres, locale)}
    </bdi>
  );
}
