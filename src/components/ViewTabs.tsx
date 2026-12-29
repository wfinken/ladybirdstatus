import { ChevronDown } from 'lucide-react';
import { routeHref, RUN_COUNTS, VIEWS } from '../lib/useRoute';
import type { Route, View } from '../lib/useRoute';

const LABELS: Record<View, string> = {
  progress: 'Progress',
  momentum: 'Momentum',
  parity: 'Parity',
  directories: 'Directories',
  explorer: 'Explorer',
};

export default function ViewTabs({ route }: { route: Route }) {
  return (
    <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Views" className="-mx-1.5 flex flex-wrap sm:mx-0 sm:gap-1">
        {VIEWS.map((view) => (
          <a
            key={view}
            href={routeHref({ ...route, view, dir: '/' })}
            className="ui-tab"
            aria-current={route.view === view ? 'page' : undefined}
          >
            {LABELS[view]}
          </a>
        ))}
      </nav>

      <label className="relative">
        <span className="sr-only">History length</span>
        <select
          value={route.runs}
          onChange={(event) => window.location.replace(routeHref({ ...route, runs: Number(event.target.value) }))}
          className="ui-control py-2 pl-3 pr-9 text-sm font-semibold"
        >
          {RUN_COUNTS.map((count) => (
            <option key={count} value={count}>
              Last {count} runs
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ui-text-muted" aria-hidden />
      </label>
    </div>
  );
}
