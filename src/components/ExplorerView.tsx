import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CornerLeftUp, ExternalLink, FileText, Folder } from 'lucide-react';
import { formatInt, formatPercent } from '../lib/format';
import { routeHref } from '../lib/useRoute';
import type { Route } from '../lib/useRoute';
import { ENGINE_LABELS, ENGINES, gapToBest, ladybirdFailures, listDirectory } from '../lib/wpt';
import type { Entry, TestTable } from '../lib/wpt';
import { ViewHeading } from './ChartParts';
import { Swatch } from './Overview';

const PAGE_SIZE = 50;

const byName = (a: Entry, b: Entry) => Number(a.isFile) - Number(b.isFile) || a.name.localeCompare(b.name);
const SORTS = {
  name: { label: 'Name', compare: byName },
  gap: { label: 'Furthest behind', compare: (a: Entry, b: Entry) => gapToBest(b) - gapToBest(a) || byName(a, b) },
  failures: { label: 'Most failures', compare: (a: Entry, b: Entry) => ladybirdFailures(b) - ladybirdFailures(a) || byName(a, b) },
};
type Sort = keyof typeof SORTS;

/** Mounted with key={dir}, so filter and page reset on navigation. */
export default function ExplorerView({ table, runIds, route }: { table: TestTable; runIds: number[]; route: Route }) {
  const { dir } = route;
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<Sort>('name');
  const [page, setPage] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  // Opening a folder or page from far down the list should start at its top.
  useEffect(() => {
    if (topRef.current && topRef.current.getBoundingClientRect().top < 0) topRef.current.scrollIntoView();
  }, [dir, page]);

  const entries = useMemo(() => listDirectory(table, dir), [table, dir]);
  const query = useDeferredValue(filter.trim().toLowerCase());
  const matches = useMemo(
    () => entries.filter((entry) => entry.name.toLowerCase().includes(query)).sort(SORTS[sort].compare),
    [entries, query, sort],
  );

  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const visible = matches.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const segments = dir.split('/').filter(Boolean);
  const dirHref = (depth: number) => routeHref({ ...route, dir: depth ? `/${segments.slice(0, depth).join('/')}/` : '/' });
  const fileHref = (path: string) => `https://wpt.fyi/results${path}?${runIds.map((id) => `run_id=${id}`).join('&')}`;

  return (
    <div ref={topRef} className="scroll-mt-6">
      <ViewHeading title="Browse the tests">
        Pass rates by folder in the latest run. “Behind” is how many more subtests the best other browser passes. Test files open on wpt.fyi.
      </ViewHeading>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <nav aria-label="Folder" className="mr-auto flex min-w-0 flex-wrap items-center gap-x-1.5 text-sm">
          {segments.length > 0 && (
            <a className="ui-icon-btn mr-1.5" href={dirHref(segments.length - 1)} aria-label="Up one folder" title="Up one folder">
              <CornerLeftUp className="h-4 w-4" />
            </a>
          )}
          <Crumb href={dirHref(0)} current={segments.length === 0} label="wpt" />
          {segments.map((segment, index) => (
            <Fragment key={index}>
              <span className="ui-text-subtle">/</span>
              <Crumb href={dirHref(index + 1)} current={index === segments.length - 1} label={segment} />
            </Fragment>
          ))}
        </nav>
        <input
          type="search"
          aria-label="Filter this folder"
          placeholder={`Filter ${formatInt(entries.length)} items`}
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
            setPage(0);
          }}
          className="ui-input w-full px-3 py-2 text-sm sm:w-56"
        />
        <label className="flex items-center gap-2 text-sm ui-text-muted">
          Sort
          <select
            className="ui-control px-3 py-2 text-sm font-semibold"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as Sort);
              setPage(0);
            }}
          >
            {Object.entries(SORTS).map(([id, { label }]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <table className="w-full table-fixed text-left text-sm tabular-nums">
        <thead className="text-xs ui-text-subtle">
          <tr>
            <th className="py-2 pr-2 font-medium">Name</th>
            <th className="w-20 py-2 pl-2 text-right font-medium">Behind</th>
            {ENGINES.map((id) => (
              <th key={id} className={`w-20 py-2 pl-2 text-right font-medium ${id === 'ladybird' ? '' : 'hidden md:table-cell'}`}>
                <span className="inline-flex items-center gap-1.5">
                  <Swatch id={id} />
                  {ENGINE_LABELS[id]}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((entry) => {
            const gap = gapToBest(entry);
            const Icon = entry.isFile ? FileText : Folder;
            return (
              <tr key={entry.path} className="ui-list-row">
                <td className="relative p-0">
                  <a
                    href={entry.isFile ? fileHref(entry.path) : routeHref({ ...route, dir: entry.path })}
                    {...(entry.isFile && { target: '_blank', rel: 'noopener noreferrer' })}
                    className="flex items-center gap-2 py-2.5 pr-2 font-medium"
                    title={entry.name}
                  >
                    <Icon className="h-4 w-4 shrink-0 ui-text-subtle" aria-hidden />
                    <span className="truncate">{entry.name}</span>
                    {entry.isFile && <ExternalLink className="h-3 w-3 shrink-0 ui-text-subtle" aria-label="Opens wpt.fyi" />}
                  </a>
                </td>
                <td className={`py-2.5 pl-2 text-right ${gap > 0 ? 'font-semibold' : 'ui-text-subtle'}`}>{gap > 0 ? formatInt(gap) : '–'}</td>
                {ENGINES.map((id, index) => (
                  <td key={id} className={`py-2.5 pl-2 text-right ${id === 'ladybird' ? 'font-semibold' : 'hidden ui-text-muted md:table-cell'}`}>
                    {formatPercent(entry.passes[index], entry.totals[index])}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {matches.length === 0 && (
        <p className="py-10 text-center text-sm ui-text-muted">{query ? `Nothing here matches “${filter.trim()}”.` : 'This folder isn’t in the latest run.'}</p>
      )}

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <button type="button" className="ui-control inline-flex items-center gap-1 px-3 py-2 font-semibold" disabled={page === 0} onClick={() => setPage(page - 1)}>
            <ChevronLeft className="h-4 w-4" aria-hidden /> Previous
          </button>
          <span className="tabular-nums ui-text-muted">
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, matches.length)} of {formatInt(matches.length)}
          </span>
          <button type="button" className="ui-control inline-flex items-center gap-1 px-3 py-2 font-semibold" disabled={page === pages - 1} onClick={() => setPage(page + 1)}>
            Next <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

function Crumb({ href, label, current }: { href: string; label: string; current: boolean }) {
  return current ? (
    <span className="font-semibold" aria-current="page">
      {label}
    </span>
  ) : (
    <a className="ui-link" href={href}>
      {label}
    </a>
  );
}
