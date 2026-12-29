import { formatAge, formatFullDay, formatInt, formatPercent, formatSigned } from '../lib/format';
import { ENGINE_LABELS, ENGINES } from '../lib/wpt';
import type { EngineId, RunPoint } from '../lib/wpt';
import { useTheme } from '../theme/useTheme';
import Sparkline from './Sparkline';

const list = new Intl.ListFormat('en', { type: 'conjunction' });

export default function Overview({ latest, history }: { latest: RunPoint; history: RunPoint[] }) {
  const { tokens } = useTheme();
  const ladybird = latest.engines.ladybird!;
  const first = history[0];
  const gained = history.length > 1 ? ladybird.passes - first.engines.ladybird!.passes : null;

  const ranked = ENGINES.filter((id) => latest.engines[id]).sort((a, b) => latest.engines[b]!.passes - latest.engines[a]!.passes);
  const behind = ranked.slice(ranked.indexOf('ladybird') + 1);

  return (
    <div className="grid gap-x-12 gap-y-8 pt-6 lg:grid-cols-[5fr_7fr] lg:items-center">
      <section>
        <p className="text-7xl font-extrabold leading-none tracking-tight sm:text-8xl">{formatPercent(ladybird.passes, ladybird.total)}</p>
        <p className="mt-4 max-w-md text-xl font-semibold leading-snug">
          of web platform subtests pass in Ladybird
          {behind.length > 0 && `, more than in ${list.format(behind.map((id) => ENGINE_LABELS[id]))}`}.
        </p>
        <p className="mt-3 max-w-md ui-text-muted">
          {formatInt(ladybird.passes)} of {formatInt(ladybird.total)} pass
          {gained !== null && (
            <>
              , <strong className="ui-text">{formatSigned(gained)}</strong> since {formatFullDay(first.time)}
            </>
          )}
          .
        </p>
        <p className="mt-3 text-sm ui-text-subtle">
          Latest run with all five browsers: {formatFullDay(latest.time)} ({formatAge(latest.time)}),{' '}
          <a className="ui-link" href={`https://github.com/web-platform-tests/wpt/commit/${latest.sha}`} target="_blank" rel="noopener noreferrer">
            {latest.sha.slice(0, 7)}
          </a>
        </p>
      </section>

      <section className="ui-panel overflow-hidden px-2 py-2 sm:px-3">
        <table className="w-full text-left tabular-nums">
          <caption className="sr-only">Browsers ranked by passing subtests in the latest run</caption>
          <thead className="text-xs ui-text-subtle">
            <tr>
              <th className="px-2 py-2 font-medium sm:px-3">Browser</th>
              <th className="px-2 py-2 text-right font-medium sm:px-3">Pass rate</th>
              <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Passing</th>
              <th className="px-2 py-2 text-right font-medium sm:px-3">vs Ladybird</th>
              <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Trend</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((id) => {
              const counts = latest.engines[id]!;
              const self = id === 'ladybird';
              return (
                <tr key={id} className={self ? 'ui-row-current font-bold' : ''}>
                  <th scope="row" className="px-2 py-3 font-semibold sm:px-3">
                    <span className="flex items-center gap-2.5">
                      <Swatch id={id} />
                      {ENGINE_LABELS[id]}
                    </span>
                  </th>
                  <td className="px-2 py-3 text-right sm:px-3">{formatPercent(counts.passes, counts.total)}</td>
                  <td className="hidden px-3 py-3 text-right sm:table-cell">{formatInt(counts.passes)}</td>
                  <td className="px-2 py-3 text-right ui-text-muted sm:px-3">{self ? '' : formatSigned(counts.passes - ladybird.passes)}</td>
                  <td className="hidden px-3 py-3 sm:table-cell">
                    <Sparkline values={history.map((run) => run.engines[id]?.passes ?? null)} color={tokens.engine[id]} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export function Swatch({ id }: { id: EngineId }) {
  return <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `var(--engine-${id})` }} />;
}
