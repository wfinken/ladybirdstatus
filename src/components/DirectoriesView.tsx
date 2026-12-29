import { useMemo } from 'react';
import { formatInt, formatPercent } from '../lib/format';
import { routeHref } from '../lib/useRoute';
import { gapToBest, listDirectory } from '../lib/wpt';
import type { TestTable } from '../lib/wpt';
import { ViewHeading } from './ChartParts';
import Sunburst from './Sunburst';

const SHOWN = 12;

export default function DirectoriesView({ table, runs }: { table: TestTable; runs: number }) {
  const dirs = useMemo(() => listDirectory(table, '/').filter((entry) => !entry.isFile), [table]);
  const hrefFor = (path: string) => routeHref({ view: 'explorer', dir: path, runs });

  const behind = dirs.filter((entry) => gapToBest(entry) > 0).sort((a, b) => gapToBest(b) - gapToBest(a));
  const largest = behind.length ? gapToBest(behind[0]) : 1;

  return (
    <>
      <ViewHeading title="Where the failures are">
        Each wedge is a top-level folder, sized by how many subtests Ladybird fails in it. Color shows each
        browser’s pass rate. Select a wedge to open the folder.
      </ViewHeading>
      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <Sunburst dirs={dirs} hrefFor={hrefFor} />
        <div>
          <h3 className="font-bold">Ladybird’s largest gaps</h3>
          <p className="mt-1 text-sm ui-text-muted">Subtests the best other browser passes beyond Ladybird.</p>
          <ol className="mt-3 text-sm tabular-nums">
            {behind.slice(0, SHOWN).map((entry) => (
              <li key={entry.path} className="ui-list-row">
                <a href={hrefFor(entry.path)} className="block py-2">
                  <span className="flex items-baseline gap-3">
                    <span className="mr-auto truncate font-semibold">{entry.name}</span>
                    <span className="ui-text-subtle">{formatPercent(entry.passes[0], entry.totals[0])} pass</span>
                    <span className="w-16 text-right font-semibold">{formatInt(gapToBest(entry))}</span>
                  </span>
                  <span
                    className="mt-1.5 block h-1 rounded-r-full"
                    style={{ width: `${(gapToBest(entry) / largest) * 100}%`, background: 'var(--engine-ladybird)' }}
                  />
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm ui-text-muted">
            Ladybird matches or beats every other browser in {dirs.length - behind.length} of {dirs.length} folders.
          </p>
        </div>
      </div>
    </>
  );
}
