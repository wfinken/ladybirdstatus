import { useCallback, useEffect, useMemo, useState } from 'react';
import { ENGINES } from './wpt';
import type { RunPoint, Snapshot } from './wpt';
import type { WorkerEvent, WorkerRequest } from './wpt.worker';

const CACHE_KEY = 'lbstatus.history.v1';
const CACHE_LIMIT = 200;

type Points = Record<string, RunPoint>;

function readCache(): Points {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Points;
  } catch {
    return {};
  }
}

/** Finished runs never change, so their totals can be kept indefinitely. */
function cachePoint(point: RunPoint) {
  if (ENGINES.some((id) => !point.engines[id]?.total)) return;
  try {
    const newest = Object.values({ ...readCache(), [point.sha]: point })
      .sort((a, b) => b.time - a.time)
      .slice(0, CACHE_LIMIT);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(newest.map((entry) => [entry.sha, entry]))));
  } catch {
    // Storage can be full or disabled; the page still works without it.
  }
}

interface State {
  shas: string[];
  points: Points;
  snapshot: Snapshot | null;
  failed: number;
  /** Which request finished or failed last; compared with the current one. */
  settled: string;
  error: string | null;
}

const EMPTY: State = { shas: [], points: {}, snapshot: null, failed: 0, settled: '', error: null };

export function useWptData(runCount: number) {
  const [refreshes, setRefreshes] = useState(0);
  const [state, setState] = useState(EMPTY);
  const request = `${runCount}:${refreshes}`;

  useEffect(() => {
    const worker = new Worker(new URL('./wpt.worker.ts', import.meta.url), { type: 'module' });
    const cached = readCache();

    worker.onmessage = ({ data }: MessageEvent<WorkerEvent>) => {
      switch (data.type) {
        case 'snapshot': {
          const { shas, snapshot } = data;
          cachePoint(snapshot.point);
          setState((current) => ({
            ...current,
            shas,
            snapshot,
            points: { ...current.points, ...cached, [snapshot.point.sha]: snapshot.point },
            failed: 0,
            error: null,
          }));
          break;
        }
        case 'point':
          cachePoint(data.point);
          setState((current) => ({ ...current, points: { ...current.points, [data.point.sha]: data.point } }));
          break;
        case 'done':
          setState((current) => ({ ...current, failed: data.failed, settled: request }));
          break;
        case 'error':
          setState((current) => ({ ...current, error: data.message, settled: request }));
          break;
      }
    };
    worker.onerror = () => setState((current) => ({ ...current, error: 'The data loader crashed', settled: request }));
    worker.postMessage({ runCount, cachedShas: Object.keys(cached) } satisfies WorkerRequest);

    return () => worker.terminate();
  }, [runCount, request]);

  /** Oldest first. */
  const history = useMemo(
    () =>
      state.shas
        .map((sha) => state.points[sha])
        .filter((point) => point?.engines.ladybird)
        .sort((a, b) => a.time - b.time),
    [state.shas, state.points],
  );

  const loading = state.settled !== request;
  return {
    history,
    snapshot: state.snapshot,
    expected: state.shas.length,
    failed: state.failed,
    loading,
    error: loading ? null : state.error,
    refresh: useCallback(() => setRefreshes((count) => count + 1), []),
  };
}
