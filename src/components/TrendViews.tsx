import { useState } from 'react';
import type { PointerEvent } from 'react';
import { stepWithKeys } from '../lib/chart';
import { formatCompact, formatDay, formatFullDay, formatInt, formatSigned, formatSignedCompact, niceTicks } from '../lib/format';
import { useWidth } from '../lib/useWidth';
import { ENGINE_LABELS, ENGINES, RIVALS } from '../lib/wpt';
import type { EngineId, RunPoint } from '../lib/wpt';
import { useTheme } from '../theme/useTheme';
import { ChartTooltip, ViewHeading } from './ChartParts';

export function ProgressView({ history }: { history: RunPoint[] }) {
  return (
    <>
      <ViewHeading title="Passing subtests over time">
        Every point is one revision of the test suite run in all five browsers. The suite keeps growing, so established
        browsers climb too.
      </ViewHeading>
      <TrendChart
        history={history}
        engines={[...ENGINES]}
        valueOf={(run, id) => run.engines[id]?.passes ?? null}
        formatTick={formatCompact}
        formatValue={formatInt}
      />
    </>
  );
}

export function ParityView({ history }: { history: RunPoint[] }) {
  return (
    <>
      <ViewHeading title="Distance from Ladybird">
        How many more subtests each browser passes than Ladybird. A line falling toward zero means Ladybird is catching up; below zero,
        Ladybird is ahead.
      </ViewHeading>
      <TrendChart
        history={history}
        engines={RIVALS}
        valueOf={(run, id) => {
          const counts = run.engines[id];
          return counts ? counts.passes - run.engines.ladybird!.passes : null;
        }}
        formatTick={formatSignedCompact}
        formatValue={formatSigned}
        baseline="Ladybird"
      />
    </>
  );
}

interface TrendChartProps {
  history: RunPoint[];
  engines: EngineId[];
  valueOf: (run: RunPoint, id: EngineId) => number | null;
  formatTick: (value: number) => string;
  formatValue: (value: number) => string;
  /** Names the zero line and forces it into view. */
  baseline?: string;
}

const HEIGHT = 380;
const MARGIN = { top: 12, right: 14, bottom: 30, left: 54 };

function TrendChart({ history, engines, valueOf, formatTick, formatValue, baseline }: TrendChartProps) {
  const { tokens } = useTheme();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hovered, setActive] = useState<number | null>(null);
  const active = hovered !== null && hovered < history.length ? hovered : null;

  const values = engines.flatMap((id) => history.map((run) => valueOf(run, id)).filter((value) => value !== null));
  const ticks = niceTicks(Math.min(...values, ...(baseline ? [0] : [])), Math.max(...values, ...(baseline ? [0] : [])));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const start = history[0].time;
  const span = history[history.length - 1].time - start || 1;

  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (time: number) => MARGIN.left + ((time - start) / span) * innerWidth;
  const y = (value: number) => MARGIN.top + innerHeight - ((value - low) / (high - low)) * innerHeight;

  const dateCount = Math.max(2, Math.min(7, Math.floor(innerWidth / 90)));
  const dates = Array.from({ length: dateCount }, (_, index) => start + (span * index) / (dateCount - 1));

  const trackPointer = (event: PointerEvent<SVGSVGElement>) => {
    const pointer = event.clientX - event.currentTarget.getBoundingClientRect().left;
    let nearest = 0;
    history.forEach((run, index) => {
      if (Math.abs(x(run.time) - pointer) < Math.abs(x(history[nearest].time) - pointer)) nearest = index;
    });
    setActive(nearest);
  };

  return (
    <>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {engines.map((id) => (
          <li key={id} className={`flex items-center gap-2 ${id === 'ladybird' ? 'font-bold' : ''}`}>
            <span className="h-0.5 w-4 rounded-full" style={{ background: tokens.engine[id] }} />
            {ENGINE_LABELS[id]}
          </li>
        ))}
      </ul>

      <div ref={ref} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label="Line chart. Use the left and right arrow keys to step through runs."
            tabIndex={0}
            className="ui-chart block touch-pan-y"
            onPointerMove={trackPointer}
            onPointerDown={trackPointer}
            onPointerLeave={() => setActive(null)}
            onBlur={() => setActive(null)}
            onKeyDown={(event) => stepWithKeys(event, active, history.length, setActive)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} stroke={tokens.chart.grid} />
                <text x={MARGIN.left - 10} y={y(tick) + 4} textAnchor="end" className="ui-chart-text">
                  {formatTick(tick)}
                </text>
              </g>
            ))}
            {dates.map((time, index) => (
              <text
                key={index}
                x={x(time)}
                y={HEIGHT - 6}
                textAnchor={index === 0 ? 'start' : index === dateCount - 1 ? 'end' : 'middle'}
                className="ui-chart-text"
              >
                {formatDay(time)}
              </text>
            ))}
            {baseline && (
              <>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(0)} y2={y(0)} stroke={tokens.engine.ladybird} strokeWidth="2" />
                <text x={MARGIN.left + 4} y={y(0) - 7} className="ui-chart-text font-bold">
                  {baseline}
                </text>
              </>
            )}

            {active !== null && (
              <line
                x1={x(history[active].time)}
                x2={x(history[active].time)}
                y1={MARGIN.top}
                y2={MARGIN.top + innerHeight}
                stroke={tokens.chart.zero}
              />
            )}
            {/* Ladybird is first in the list; draw it last so it stays on top. */}
            {[...engines].reverse().map((id) => (
              <g key={id}>
                <polyline
                  points={history
                    .flatMap((run) => {
                      const value = valueOf(run, id);
                      return value === null ? [] : [`${x(run.time)},${y(value)}`];
                    })
                    .join(' ')}
                  fill="none"
                  stroke={tokens.engine[id]}
                  strokeWidth={id === 'ladybird' ? 3 : 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {active !== null && valueOf(history[active], id) !== null && (
                  <circle
                    cx={x(history[active].time)}
                    cy={y(valueOf(history[active], id)!)}
                    r="5"
                    fill={tokens.engine[id]}
                    stroke="var(--ui-card-strong)"
                    strokeWidth="2"
                  />
                )}
              </g>
            ))}
          </svg>
        )}

        {active !== null && (
          <ChartTooltip
            x={x(history[active].time)}
            width={width}
            title={`${formatFullDay(history[active].time)}, ${history[active].sha.slice(0, 7)}`}
            rows={engines
              .flatMap((id) => {
                const value = valueOf(history[active], id);
                return value === null ? [] : [{ id, value }];
              })
              .sort((a, b) => b.value - a.value)
              .map(({ id, value }) => ({
                label: ENGINE_LABELS[id],
                value: formatValue(value),
                color: tokens.engine[id],
                strong: id === 'ladybird',
              }))}
          />
        )}
      </div>
    </>
  );
}
