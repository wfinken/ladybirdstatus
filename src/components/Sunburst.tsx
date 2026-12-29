import { useMemo, useState } from 'react';
import type { PointerEvent } from 'react';
import { formatInt, formatPercent } from '../lib/format';
import { useWidth } from '../lib/useWidth';
import { ENGINE_LABELS, ENGINES, ladybirdFailures } from '../lib/wpt';
import type { EngineId, Entry } from '../lib/wpt';
import { useTheme } from '../theme/useTheme';

const TAU = Math.PI * 2;
const GAP = 0.008;
const TOP = -Math.PI / 2;
// Ladybird on the outside, where wedges are widest.
const RINGS: EngineId[] = ['chrome', 'edge', 'firefox', 'safari', 'ladybird'];

interface Hover {
  x: number;
  y: number;
  dir: Entry;
}

export default function Sunburst({ dirs, hrefFor }: { dirs: Entry[]; hrefFor: (path: string) => string }) {
  const { tokens } = useTheme();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [offset, setOffset] = useState(0);
  const [hover, setHover] = useState<Hover | null>(null);

  // Wedges continue past a full turn; the slider brings the rest into view.
  const { wedges, length } = useMemo(() => {
    const weighted = dirs
      .map((dir) => ({ dir, size: ladybirdFailures(dir) }))
      .sort((a, b) => b.size - a.size)
      .map(({ dir, size }) => ({ dir, weight: 16 + size ** 0.6 }));
    const firstTurn = weighted.slice(0, 25).reduce((sum, { weight }) => sum + weight, 0) || 1;
    const placed: { dir: Entry; start: number; end: number }[] = [];
    let cursor = 0;
    for (const { dir, weight } of weighted) {
      const end = cursor + (weight / firstTurn) * 1.85 * Math.PI;
      placed.push({ dir, start: cursor, end });
      cursor = end;
    }
    return { wedges: placed, length: cursor };
  }, [dirs]);

  const size = Math.min(width, 620);
  const labelled = size >= 460;
  const outer = size / 2 - (labelled ? 90 : 4);
  const inner = outer * 0.24;
  const ring = (outer - inner) / RINGS.length;
  const center = size / 2;
  const furthest = Math.max(0, length - TAU);

  const visible = wedges.flatMap(({ dir, start, end }) => {
    const from = Math.max(0, start - offset) + GAP / 2;
    const to = Math.min(TAU, end - offset) - GAP / 2;
    return to - from > GAP / 2 ? [{ dir, from: TOP + from, to: TOP + to }] : [];
  });

  const track = (event: PointerEvent, dir: Entry) => {
    const box = event.currentTarget.closest('svg')!.getBoundingClientRect();
    setHover({ x: event.clientX - box.left, y: event.clientY - box.top, dir });
  };

  const point = (radius: number, angle: number) => `${center + radius * Math.cos(angle)},${center + radius * Math.sin(angle)}`;
  const sector = (from: number, to: number, near: number, far: number) => {
    const large = to - from > Math.PI ? 1 : 0;
    return `M${point(near, from)}A${near},${near} 0 ${large} 1 ${point(near, to)}L${point(far, to)}A${far},${far} 0 ${large} 0 ${point(far, from)}Z`;
  };
  const { heatHigh, heatMid, heatLow } = tokens.chart;

  return (
    <div ref={ref} className="min-w-0">
      {size > 0 && (
        <div className="relative mx-auto" style={{ width: size }}>
          <svg width={size} height={size} className="block" onPointerLeave={() => setHover(null)}>
            {visible.map(({ dir, from, to }) => {
              const mid = (from + to) / 2;
              const side = Math.cos(mid);
              // Horizontal text needs more room where neighbours sit side by side (top and bottom).
              const showLabel = labelled && (to - from) * outer > 13 + 45 * Math.sin(mid) ** 6;
              return (
                <a
                  key={dir.path}
                  href={hrefFor(dir.path)}
                  className="ui-wedge"
                  aria-label={`${dir.name}: Ladybird passes ${formatPercent(dir.passes[0], dir.totals[0])}`}
                  onPointerMove={(event) => track(event, dir)}
                >
                  {RINGS.map((id, index) => {
                    const engine = ENGINES.indexOf(id);
                    const near = inner + index * ring;
                    return (
                      <path
                        key={id}
                        d={sector(from, to, near, near + ring - 2)}
                        fill={dir.totals[engine] ? heat(dir.passes[engine] / dir.totals[engine], heatHigh, heatMid, heatLow) : 'transparent'}
                      />
                    );
                  })}
                  {showLabel && (
                    <text
                      x={center + (outer + 8) * Math.cos(mid)}
                      y={center + (outer + 8) * Math.sin(mid)}
                      textAnchor={side > 0.12 ? 'start' : side < -0.12 ? 'end' : 'middle'}
                      dominantBaseline="middle"
                      className="ui-chart-text"
                    >
                      {dir.name.length > 13 ? `${dir.name.slice(0, 12)}…` : dir.name}
                    </text>
                  )}
                </a>
              );
            })}
          </svg>

          {hover && (
            <div
              className="ui-tooltip pointer-events-none absolute z-10 px-3 py-2.5 text-sm"
              style={{
                top: Math.min(hover.y + 14, size - 170),
                ...(hover.x > size / 2 ? { right: size - hover.x + 14 } : { left: hover.x + 14 }),
              }}
            >
              <div className="mb-1 font-semibold">{hover.dir.name}</div>
              {ENGINES.map((id, index) => (
                <div key={id} className={`flex justify-between gap-6 whitespace-nowrap leading-6 ${index === 0 ? 'font-semibold' : ''}`}>
                  {ENGINE_LABELS[id]}
                  <span className="tabular-nums">{formatPercent(hover.dir.passes[index], hover.dir.totals[index])}</span>
                </div>
              ))}
              <div className="mt-1 ui-text-muted">{formatInt(ladybirdFailures(hover.dir))} Ladybird failures</div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 space-y-4 text-sm ui-text-muted">
        {furthest > 0 && (
          <label className="flex items-center gap-3">
            <span className="shrink-0">Rotate</span>
            <input
              type="range"
              className="ui-range w-full"
              min={0}
              max={furthest}
              step="any"
              value={Math.min(offset, furthest)}
              onChange={(event) => setOffset(Number(event.target.value))}
            />
            <span className="shrink-0">{dirs.length} folders</span>
          </label>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <span>Rings, inside out: {RINGS.map((id) => ENGINE_LABELS[id]).join(', ')}</span>
          <span className="flex items-center gap-2 tabular-nums">
            100%
            {[1, 0.96, 0.84, 0.64, 0.36, 0].map((rate) => (
              <span key={rate} className="-mx-1 h-3 w-5" style={{ background: heat(rate, heatHigh, heatMid, heatLow) }} title={`${rate * 100}%`} />
            ))}
            0% pass
          </span>
        </div>
      </div>
    </div>
  );
}

/** Most folders pass above 90%, so the scale spends most of its range up there. */
function heat(rate: number, high: string, mid: string, low: string): string {
  const failing = Math.sqrt(1 - rate);
  return failing < 0.5
    ? `color-mix(in oklab, ${mid} ${failing * 200}%, ${high})`
    : `color-mix(in oklab, ${low} ${(failing - 0.5) * 200}%, ${mid})`;
}
