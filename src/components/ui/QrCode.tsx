import { encode } from "uqr";

/**
 * A QR code drawn as one SVG path from uqr's module matrix (computed here, in
 * the page: a secret in the value never goes to another service). Dark
 * modules on a white tile with a quiet zone, in both themes, so phone
 * cameras read it; never mirrored in right-to-left layouts.
 */
export function QrCode({ value, label, size = 192 }: { value: string; label: string; size?: number }) {
  const { data, size: modules } = encode(value, { ecc: "M", border: 0 });
  let path = "";
  data.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`;
    }),
  );
  return (
    <div className="inline-flex rounded-lg bg-white p-4">
      <svg role="img" aria-label={label} viewBox={`0 0 ${modules} ${modules}`} width={size} height={size} shapeRendering="crispEdges" className="text-shell" data-testid="qr-code">
        <path d={path} fill="currentColor" />
      </svg>
    </div>
  );
}
