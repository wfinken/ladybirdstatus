import { describe, expect, it } from 'vitest';
import { buildSnapshot, countResult, gapToBest, listDirectory, pointFromSearch } from './wpt';
import type { WptRun } from './wpt';

const run = (id: number, browser_name: string): WptRun => ({
  id,
  browser_name,
  time_start: '2026-12-18T09:45:00Z',
  results_url: '',
});
const runs = [run(1, 'chrome'), run(2, 'ladybird')];

const snapshot = buildSnapshot('abc', [
  { run: runs[0], summary: { '/css/a/x.html': { s: 'O', c: [9, 10] }, '/css/crash.html': { s: 'P', c: [0, 0] }, '/dom/y.html': { s: 'O', c: [2, 2] } } },
  { run: runs[1], summary: { '/css/a/x.html': { s: 'O', c: [4, 10] }, '/css/crash.html': { s: 'F', c: [0, 0] } } },
]);

describe('countResult', () => {
  it('uses subtests when there are any', () => expect(countResult(3, 5, 'O')).toEqual({ passes: 3, total: 5 }));
  it('counts a harness-only pass or failure as one subtest', () => {
    expect(countResult(0, 0, 'P')).toEqual({ passes: 1, total: 1 });
    expect(countResult(0, 0, 'E')).toEqual({ passes: 0, total: 1 });
  });
  it('ignores tests the engine did not run', () => expect(countResult(0, 0, '')).toEqual({ passes: 0, total: 0 }));
});

describe('history and snapshot', () => {
  it('produce identical totals for the same run', () => {
    const fromSearch = pointFromSearch('abc', {
      runs,
      results: [
        { test: '/css/a/x.html', legacy_status: [{ passes: 9, total: 10, status: 'O' }, { passes: 4, total: 10, status: 'O' }] },
        { test: '/css/crash.html', legacy_status: [{ passes: 0, total: 0, status: 'P' }, { passes: 0, total: 0, status: 'F' }] },
        { test: '/dom/y.html', legacy_status: [{ passes: 2, total: 2, status: 'O' }, { passes: 0, total: 0, status: '' }] },
      ],
    });
    expect(fromSearch).toEqual(snapshot.point);
    expect(snapshot.point.engines).toEqual({ chrome: { passes: 12, total: 13 }, ladybird: { passes: 4, total: 11 } });
  });
});

describe('listDirectory', () => {
  it('groups by the next path segment', () => {
    const root = listDirectory(snapshot.table, '/');
    expect(root.map((entry) => [entry.path, entry.isFile])).toEqual([['/css/', false], ['/dom/', false]]);
    expect(gapToBest(root[0])).toBe(6);
  });
  it('separates files from folders', () => {
    expect(listDirectory(snapshot.table, '/css/').map((entry) => [entry.name, entry.isFile])).toEqual([['a', false], ['crash.html', true]]);
  });
});
