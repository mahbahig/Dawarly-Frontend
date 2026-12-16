import type { CSSProperties } from "react";

/**
 * The landing hero's drawing: a front brake taken apart, as on a parts
 * catalogue page. Disc, pads, caliper and bolts sit along one dashed axis;
 * each carries a numbered callout matching the legend beside it (the legend
 * holds the links; the drawing is one labelled image). On load the parts
 * slide out along the axis once (globals.css `.explode`); with reduced motion
 * they are simply in place.
 *
 * Geometry: the axis leaves the disc's rim at -27.6°, so every exploded part
 * is drawn in its own frame rotated to the axis and slides along its x.
 */
const AXIS = -27.6;
const line = "fill-none stroke-current";

function Part({ x, y, slide, delay, children }: { x: number; y: number; slide: number; delay: number; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${AXIS})`}>
      <g className="explode" style={{ "--slide": `${slide}px`, "--explode-delay": `${delay}ms` } as CSSProperties}>
        {children}
      </g>
    </g>
  );
}

function Callout({ n, x, y, from }: { n: number; x: number; y: number; from: [number, number] }) {
  return (
    <g className="callout" style={{ "--explode-delay": `${700 + n * 90}ms` } as CSSProperties}>
      <path d={`M${from[0]} ${from[1]} L${x} ${y}`} className="fill-none stroke-fg-subtle" strokeWidth="1" />
      <circle cx={x} cy={y} r="14" className="fill-brand stroke-brand-fg" strokeWidth="1.5" />
      <text x={x} y={y} dy="0.36em" textAnchor="middle" className="fill-brand-fg font-display text-sm font-bold">
        {n}
      </text>
    </g>
  );
}

export function BrakeDiagram({ title, className }: { title: string; className?: string }) {
  // The five drilled lug holes and eight cross-drilled holes of the disc.
  const lugs = Array.from({ length: 5 }, (_, i) => (i * 2 * Math.PI) / 5 - Math.PI / 2);
  const drills = Array.from({ length: 10 }, (_, i) => (i * 2 * Math.PI) / 10);
  return (
    <svg viewBox="0 0 600 460" role="img" aria-label={title} className={className}>
      <g transform="translate(0 30)" className="text-fg" strokeLinejoin="round" strokeLinecap="round">
        {/* The axis the parts slide along. */}
        <path d="M300 188 L580 41" className="fill-none stroke-fg-subtle" strokeWidth="1" strokeDasharray="6 6" />

        {/* 1 Disc, face on. */}
        <g>
          <circle cx="200" cy="240" r="130" className="fill-surface stroke-current" strokeWidth="2" />
          <circle cx="200" cy="240" r="112" className={line} strokeWidth="1" strokeDasharray="2 5" />
          <circle cx="200" cy="240" r="60" className="fill-surface-muted stroke-current" strokeWidth="1.75" />
          <circle cx="200" cy="240" r="22" className="fill-bg stroke-current" strokeWidth="1.75" />
          {lugs.map((a) => (
            <circle key={a} cx={200 + 40 * Math.cos(a)} cy={240 + 40 * Math.sin(a)} r="6" className="fill-bg stroke-current" strokeWidth="1.5" />
          ))}
          {drills.map((a) => (
            <circle key={a} cx={200 + 90 * Math.cos(a)} cy={240 + 90 * Math.sin(a)} r="4" className="fill-bg stroke-current" strokeWidth="1.25" />
          ))}
        </g>

        {/* 2 Pads: backing plate and friction block, two of them. */}
        {[
          [362, 155.6, 180],
          [401.9, 134.8, 140],
        ].map(([x, y, slide], i) => (
          <Part key={i} x={x} y={y} slide={-slide} delay={200 + i * 80}>
            <rect x="-14" y="-42" width="28" height="84" rx="7" className="fill-surface stroke-current" strokeWidth="1.75" />
            <rect x="-8" y="-34" width="16" height="68" rx="4" className="fill-surface-muted stroke-current" strokeWidth="1.25" />
          </Part>
        ))}

        {/* 3 Caliper: the body, the bridge window, two pistons. */}
        <Part x={490} y={88.5} slide={-200} delay={360}>
          <rect x="-44" y="-60" width="88" height="120" rx="18" className="fill-surface stroke-current" strokeWidth="2" />
          <rect x="-22" y="-36" width="44" height="72" rx="9" className="fill-bg stroke-current" strokeWidth="1.5" />
          <circle cx="0" cy="-17" r="9" className="fill-surface-muted stroke-current" strokeWidth="1.25" />
          <circle cx="0" cy="17" r="9" className="fill-surface-muted stroke-current" strokeWidth="1.25" />
          <path d="M-44 -38 h-10 M-44 38 h-10" className={line} strokeWidth="1.75" />
        </Part>

        {/* 4 Bolts: hex head and threaded shank. */}
        {[
          [556, 33, 270],
          [572, 74, 270],
        ].map(([x, y, slide], i) => (
          <Part key={i} x={x} y={y} slide={-slide} delay={460 + i * 60}>
            <path d="M-6 -10.4 L6 -10.4 L12 0 L6 10.4 L-6 10.4 L-12 0 Z" className="fill-surface stroke-current" strokeWidth="1.5" />
            <path d="M-12 0 H-40 M-16 -4 H-40 M-16 4 H-40" className={line} strokeWidth="1.25" />
          </Part>
        ))}

        <Callout n={1} x={64} y={392} from={[112, 334]} />
        <Callout n={2} x={404} y={226} from={[372, 178]} />
        <Callout n={3} x={540} y={186} from={[508, 140]} />
        <Callout n={4} x={516} y={-8} from={[548, 22]} />
      </g>
    </svg>
  );
}
