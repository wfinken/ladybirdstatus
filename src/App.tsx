import { RefreshCcw } from 'lucide-react';
import DirectoriesView from './components/DirectoriesView';
import ExplorerView from './components/ExplorerView';
import Footer from './components/Footer';
import Header from './components/Header';
import MomentumView from './components/MomentumView';
import Overview from './components/Overview';
import { ParityView, ProgressView } from './components/TrendViews';
import ViewTabs from './components/ViewTabs';
import { useRoute } from './lib/useRoute';
import { useWptData } from './lib/useWptData';

export default function App() {
  const route = useRoute();
  const { history, snapshot, expected, failed, loading, error, refresh } = useWptData(route.runs);
  const isTrend = route.view === 'progress' || route.view === 'momentum' || route.view === 'parity';

  return (
    <div className="app-shell min-h-screen">
      <Header loading={loading} onRefresh={refresh} />

      <main className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        {error && (
          <div role="alert" className="ui-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span>
              Couldn’t load test results: {error}.{snapshot && ' Showing the last results that loaded.'}
            </span>
            <button type="button" className="ui-control px-3 py-1.5 font-semibold" onClick={refresh}>
              Try again
            </button>
          </div>
        )}

        {snapshot ? (
          <>
            <Overview latest={snapshot.point} history={history} />
            <ViewTabs route={route} />
            <section className="ui-panel p-4 sm:p-6" aria-live="off">
              {isTrend && history.length < 2 ? (
                <Placeholder height={380} label={loading ? 'Loading earlier runs…' : 'Not enough runs to draw a trend.'} />
              ) : (
                <>
                  {route.view === 'progress' && <ProgressView history={history} />}
                  {route.view === 'momentum' && <MomentumView history={history} />}
                  {route.view === 'parity' && <ParityView history={history} />}
                </>
              )}
              {route.view === 'directories' && <DirectoriesView table={snapshot.table} runs={route.runs} />}
              {route.view === 'explorer' && (
                <ExplorerView key={route.dir} table={snapshot.table} runIds={snapshot.runIds} route={route} />
              )}
              {isTrend && (
                <p className="mt-4 min-h-5 text-sm ui-text-subtle" role="status">
                  {loading && expected > 0 && history.length < expected
                    ? `Loading earlier runs: ${history.length} of ${expected}`
                    : failed > 0 && `${failed} of ${expected} runs couldn’t be loaded and are left out.`}
                </p>
              )}
            </section>
          </>
        ) : (
          !error && (
            <div className="ui-panel p-6">
              <Placeholder height={520} label="Loading the latest test run…" />
            </div>
          )
        )}

        <Footer />
      </main>
    </div>
  );
}

function Placeholder({ height, label }: { height: number; label: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 text-sm ui-text-muted" style={{ height }} role="status">
      <RefreshCcw className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
      {label}
    </div>
  );
}
