export const ENGINES = ['ladybird', 'chrome', 'edge', 'firefox', 'safari'] as const;
export type EngineId = (typeof ENGINES)[number];

export const ENGINE_LABELS: Record<EngineId, string> = {
  ladybird: 'Ladybird',
  chrome: 'Chrome',
  edge: 'Edge',
  firefox: 'Firefox',
  safari: 'Safari',
};

export const RIVALS = ENGINES.filter((id) => id !== 'ladybird');

export interface Counts {
  passes: number;
  total: number;
}

/** One aligned WPT run: the same test revision executed by every engine. */
export interface RunPoint {
  sha: string;
  /** Start of the Ladybird run, ms since epoch. */
  time: number;
  engines: Partial<Record<EngineId, Counts>>;
}

/** Per-test results. Row i, engine e lives at index i * ENGINES.length + e. */
export interface TestTable {
  paths: string[];
  passes: Uint32Array;
  totals: Uint32Array;
}

export interface Snapshot {
  point: RunPoint;
  table: TestTable;
  runIds: number[];
}

export interface WptRun {
  id: number;
  browser_name: string;
  time_start: string;
  results_url: string;
}

export type SummaryFile = Record<string, { s?: string; c?: number[] }>;

export interface SearchResponse {
  runs: WptRun[];
  results: { test: string; legacy_status: { passes: number; total: number; status: string }[] }[];
}

export function isEngine(name: string): name is EngineId {
  return (ENGINES as readonly string[]).includes(name);
}

/**
 * The single counting rule for every number in the app.
 *
 * Tests without subtests report 0/0 and carry their outcome in the harness
 * status instead. wpt.fyi counts each of those as one subtest, so we do too.
 * An empty status means the engine did not run the test at all.
 */
export function countResult(passes: number, total: number, status: string | undefined): Counts {
  if (total > 0) return { passes, total };
  if (!status) return { passes: 0, total: 0 };
  return { passes: status === 'P' ? 1 : 0, total: 1 };
}

export function buildSnapshot(sha: string, files: { run: WptRun; summary: SummaryFile }[]): Snapshot {
  const stride = ENGINES.length;
  const rows = new Map<string, number>();
  for (const { summary } of files) {
    for (const path in summary) {
      if (!rows.has(path)) rows.set(path, rows.size);
    }
  }

  const passes = new Uint32Array(rows.size * stride);
  const totals = new Uint32Array(rows.size * stride);
  const engines: RunPoint['engines'] = {};

  for (const { run, summary } of files) {
    if (!isEngine(run.browser_name)) continue;
    const column = ENGINES.indexOf(run.browser_name);
    const sum: Counts = { passes: 0, total: 0 };
    for (const path in summary) {
      const { s, c } = summary[path];
      const counts = countResult(c?.[0] ?? 0, c?.[1] ?? 0, s);
      const index = rows.get(path)! * stride + column;
      passes[index] = counts.passes;
      totals[index] = counts.total;
      sum.passes += counts.passes;
      sum.total += counts.total;
    }
    engines[run.browser_name] = sum;
  }

  return {
    point: { sha, time: runTime(files.map((file) => file.run)), engines },
    table: { paths: [...rows.keys()], passes, totals },
    runIds: files.map((file) => file.run.id),
  };
}

export function pointFromSearch(sha: string, { runs, results }: SearchResponse): RunPoint {
  const sums = runs.map((): Counts => ({ passes: 0, total: 0 }));
  for (const { legacy_status } of results) {
    legacy_status.forEach((entry, index) => {
      if (!entry || !sums[index]) return;
      const counts = countResult(entry.passes, entry.total, entry.status);
      sums[index].passes += counts.passes;
      sums[index].total += counts.total;
    });
  }

  const engines: RunPoint['engines'] = {};
  runs.forEach((run, index) => {
    if (isEngine(run.browser_name)) engines[run.browser_name] = sums[index];
  });
  return { sha, time: runTime(runs), engines };
}

function runTime(runs: WptRun[]): number {
  const run = runs.find((candidate) => candidate.browser_name === 'ladybird') ?? runs[0];
  return Date.parse(run.time_start);
}

export interface Entry {
  name: string;
  path: string;
  isFile: boolean;
  passes: number[];
  totals: number[];
}

/** Direct children of a directory ("/" or "/css/"), aggregated per engine. */
export function listDirectory(table: TestTable, dir: string): Entry[] {
  const stride = ENGINES.length;
  const entries = new Map<string, Entry>();

  table.paths.forEach((path, row) => {
    if (!path.startsWith(dir)) return;
    const slash = path.indexOf('/', dir.length);
    const isFile = slash === -1;
    const key = isFile ? path : path.slice(0, slash + 1);

    let entry = entries.get(key);
    if (!entry) {
      entry = {
        name: path.slice(dir.length, isFile ? undefined : slash),
        path: key,
        isFile,
        passes: new Array<number>(stride).fill(0),
        totals: new Array<number>(stride).fill(0),
      };
      entries.set(key, entry);
    }
    for (let engine = 0; engine < stride; engine += 1) {
      entry.passes[engine] += table.passes[row * stride + engine];
      entry.totals[engine] += table.totals[row * stride + engine];
    }
  });

  return [...entries.values()];
}

/** Ladybird is column 0; positive means the best other browser passes more. */
export function gapToBest(entry: Entry): number {
  return Math.max(...entry.passes.slice(1)) - entry.passes[0];
}

export function ladybirdFailures(entry: Entry): number {
  return entry.totals[0] - entry.passes[0];
}
