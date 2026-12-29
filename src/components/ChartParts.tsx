import type { ReactNode } from 'react';

export function ViewHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed ui-text-muted">{children}</p>
    </div>
  );
}

export interface TooltipRow {
  label: string;
  value: string;
  color?: string;
  strong?: boolean;
}

/** Sits beside the crosshair, flipping sides so it never covers the hovered point. */
export function ChartTooltip({ x, width, title, rows }: { x: number; width: number; title: string; rows: TooltipRow[] }) {
  return (
    <div
      className="ui-tooltip pointer-events-none absolute top-2 z-10 px-3 py-2.5 text-sm"
      style={x > width / 2 ? { right: width - x + 12 } : { left: x + 12 }}
    >
      <div className="mb-1.5 whitespace-nowrap font-semibold">{title}</div>
      {rows.map((row) => (
        <div key={row.label} className={`flex items-center gap-2 whitespace-nowrap leading-6 ${row.strong ? 'font-semibold' : ''}`}>
          <span className="h-2 w-2 rounded-full" style={{ background: row.color ?? 'transparent' }} />
          {row.label}
          <span className="ml-auto pl-5 tabular-nums">{row.value}</span>
        </div>
      ))}
    </div>
  );
}
