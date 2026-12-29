import { buildSnapshot, isEngine, pointFromSearch } from './wpt';
import type { RunPoint, SearchResponse, Snapshot, SummaryFile, WptRun } from './wpt';

// Each historical run is ~45 MB of JSON once decompressed. Parsing here keeps
// the page responsive, and only the totals cross back to the main thread.

export interface WorkerRequest {
  runCount: number;
  cachedShas: string[];
}

export type WorkerEvent =
  | { type: 'snapshot'; shas: string[]; snapshot: Snapshot }
  | { type: 'point'; point: RunPoint }
  | { type: 'done'; failed: number }
  | { type: 'error'; message: string };

const API = 'https://wpt.fyi/api';
const PRODUCTS = ['chrome[experimental]', 'edge[experimental]', 'firefox[experimental]', 'safari[experimental]', 'ladybird']
  .map((product) => `product=${encodeURIComponent(product)}`)
  .join('&');
const CONCURRENCY = 3;

const send = (event: WorkerEvent, transfer: Transferable[] = []) => self.postMessage(event, { transfer });

async function getJson<T>(url: string): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${new URL(url).hostname} responded with ${response.status}`);
      return (await response.json()) as T;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

const getRuns = async (sha: string) =>
  (await getJson<WptRun[]>(`${API}/runs?sha=${sha}&${PRODUCTS}`)).filter((run) => isEngine(run.browser_name));

async function load({ runCount, cachedShas }: WorkerRequest) {
  const shas = await getJson<string[]>(`${API}/shas?${PRODUCTS}&aligned=true&max-count=${runCount}&label=master`);
  if (!shas?.length) throw new Error('wpt.fyi has no aligned runs right now');

  const runs = await getRuns(shas[0]);
  const files = await Promise.all(runs.map(async (run) => ({ run, summary: await getJson<SummaryFile>(run.results_url) })));
  if (!files.some((file) => file.run.browser_name === 'ladybird')) throw new Error('The latest run has no Ladybird results');

  const snapshot = buildSnapshot(shas[0], files);
  send({ type: 'snapshot', shas, snapshot }, [snapshot.table.passes.buffer, snapshot.table.totals.buffer]);

  const known = new Set(cachedShas);
  const queue = shas.slice(1).filter((sha) => !known.has(sha));
  let failed = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let sha = queue.shift(); sha; sha = queue.shift()) {
        try {
          const ids = (await getRuns(sha)).map((run) => run.id).join(',');
          send({ type: 'point', point: pointFromSearch(sha, await getJson<SearchResponse>(`${API}/search?run_ids=${ids}`)) });
        } catch {
          failed += 1;
        }
      }
    }),
  );
  send({ type: 'done', failed });
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  load(event.data).catch((error: unknown) =>
    send({ type: 'error', message: error instanceof Error ? error.message : 'Unknown error' }),
  );
};
