import { useSyncExternalStore } from 'react';

export const VIEWS = ['progress', 'momentum', 'parity', 'directories', 'explorer'] as const;
export type View = (typeof VIEWS)[number];

export const RUN_COUNTS = [5, 25, 50, 100];
const DEFAULT_RUNS = 25;

export interface Route {
  view: View;
  /** Explorer directory, always with leading and trailing slash. */
  dir: string;
  runs: number;
}

// Routes look like #/explorer/css/css-grid/?runs=50, so views can be linked and Back works.
export function parseRoute(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [view, ...segments] = path.split('/').filter(Boolean);
  const runs = Number(new URLSearchParams(query).get('runs'));
  return {
    view: VIEWS.find((candidate) => candidate === view) ?? 'progress',
    dir: segments.length ? `/${segments.map(decode).join('/')}/` : '/',
    runs: RUN_COUNTS.includes(runs) ? runs : DEFAULT_RUNS,
  };
}

function decode(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function routeHref({ view, dir, runs }: Route): string {
  const path = view === 'explorer' ? dir.split('/').map(encodeURIComponent).join('/') : '';
  return `#/${view}${path}${runs === DEFAULT_RUNS ? '' : `?runs=${runs}`}`;
}

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}
