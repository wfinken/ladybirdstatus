import { useState } from 'react';
import { labelIndexes, stepWithKeys } from '../lib/chart';
import { formatDay, formatFullDay, formatSigned, formatSignedCompact, niceTicks } from '../lib/format';
import { useWidth } from '../lib/useWidth';
import { ENGINE_LABELS, ENGINES } from '../lib/wpt';
import type { RunPoint } from '../lib/wpt';
import { useTheme } from '../theme/useTheme';
import { ChartTooltip, ViewHeading } from './ChartParts';

const HEIGHT = 380;
const MARGIN = { top: 12, right: 14, bottom: 30, left: 54 };
const AVERAGE_WINDOW = 5;

export default function MomentumView({ history }: { history: RunPoint[] }) {
  const { tokens } = useTheme();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hovered, setActive] = useState<number | null>(null);

  const steps = history.slice(1).map((run, index) => ({
    run,
    changes: ENGINES.flatMap((id) => {
      const now = run.engines[id];
      const before = history[index].engines[id];
      return now && before ? [{ id, change: now.passes - before.passes }] : [];
    }),
    change: run.engines.ladybird!.passes - history[index].engines.ladybird!.passes,
  }));
  const active = hovered !== null && hovered < steps.length ? hovered : null;

  const averages = steps.map((_, index) => {
    const recent = steps.slice(Math.max(0, index - AVERAGE_WINDOW + 1), index + 1);
    return recent.reduce((sum, step) => sum + step.change, 0) / recent.length;
  });

  const changes = steps.map((step) => step.change);
  const ticks = niceTicks(Math.min(0, ...changes), Math.max(0, ...changes));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const slot = innerWidth / steps.length;
  const bar = Math.max(1, Math.min(24, slot - 2, slot * 0.7));
  const x = (index: number) => MARGIN.left + (index + 0.5) * slot;
  const y = (value: number) => MARGIN.top + innerHeight - ((value - low) / (high - low)) * innerHeight;

  const gains = changes.filter((change) => change > 0).length;

  return (
    <>
      <ViewHeading title="Change between runs">
        Subtests Ladybird gained or lost since the previous run. It improved in {gains} of the last {steps.length}. Single-run swings can
        come from flaky tests or changes to the suite itself.
      </ViewHeading>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        <li className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm" style={{ background: tokens.engine.ladybird }} /> Gain
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm" style={{ background: tokens.chart.axis }} /> Loss
        </li>
        <li className="flex items-center gap-2">
          <span className="w-4 border-t-2 border-dashed" style={{ borderColor: 'var(--ui-text)' }} /> {AVERAGE_WINDOW}-run average
        </li>
      </ul>

      <div ref={ref} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label="Bar chart. Use the left and right arrow keys to step through runs."
            tabIndex={0}
            className="ui-chart block touch-pan-y"
            onPointerLeave={() => setActive(null)}
            onBlur={() => setActive(null)}
            onKeyDown={(event) => stepWithKeys(event, active, steps.length, setActive)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke={tick === 0 ? tokens.chart.zero : tokens.chart.grid}
                />
                <text x={MARGIN.left - 10} y={y(tick) + 4} textAnchor="end" className="ui-chart-text">
                  {formatSignedCompact(tick)}
                </text>
              </g>
            ))}
            {steps.map(({ run, change }, index) => (
              <path
                key={run.sha}
                d={barPath(x(index) - bar / 2, y(0), bar, y(change) - y(0))}
                fill={change >= 0 ? tokens.engine.ladybird : tokens.chart.axis}
                opacity={active === null || active === index ? 1 : 0.5}
              />
            ))}
            <polyline
              points={averages.map((value, index) => `${x(index)},${y(value)}`).join(' ')}
              fill="none"
              stroke="var(--ui-text)"
              strokeWidth="1.5"
              strokeDasharray="6 4"
              strokeLinejoin="round"
            />
            {labelIndexes(steps.length, innerWidth).map((index) => (
              <text key={index} x={x(index)} y={HEIGHT - 6} textAnchor={index === steps.length - 1 ? 'end' : 'middle'} dx={index === steps.length - 1 ? slot / 2 : 0} className="ui-chart-text">
                {formatDay(steps[index].run.time)}
              </text>
            ))}
            {steps.map(({ run }, index) => (
              <rect
                key={run.sha}
                x={x(index) - slot / 2}
                y={MARGIN.top}
                width={slot}
                height={innerHeight}
                fill="transparent"
                onPointerEnter={() => setActive(index)}
                onPointerDown={() => setActive(index)}
              />
            ))}
          </svg>
        )}

        {active !== null && (
          <ChartTooltip
            x={x(active)}
            width={width}
            title={`${formatFullDay(steps[active].run.time)}, ${steps[active].run.sha.slice(0, 7)}`}
            rows={[
              ...steps[active].changes.map(({ id, change }) => ({
                label: ENGINE_LABELS[id],
                value: formatSigned(change),
                color: tokens.engine[id],
                strong: id === 'ladybird',
              })),
              { label: `${AVERAGE_WINDOW}-run average`, value: formatSigned(Math.round(averages[active])) },
            ]}
          />
        )}
      </div>
    </>
  );
}

/** Bar with rounded corners at the data end only; height may be negative (upwards). */
function barPath(left: number, base: number, width: number, height: number): string {
  const radius = Math.min(3, width / 2, Math.abs(height));
  const inset = Math.sign(height) * radius;
  return `M${left},${base}v${height - inset}q0,${inset} ${radius},${inset}h${width - radius * 2}q${radius},0 ${radius},${-inset}v${inset - height}z`;
}
