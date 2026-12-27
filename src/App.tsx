import { useEffect } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { LegalPage } from './pages/LegalPage';
import { ObanggiPage } from './pages/ObanggiPage';
import { OracleHubPage } from './pages/OracleHubPage';
import { ReportPage } from './pages/ReportPage';
import { ResultPage } from './pages/ResultPage';
import { RicePage } from './pages/RicePage';
import { YutPage } from './pages/YutPage';
import { navigate, useRoute } from './router';
import { useApp } from './state/AppContext';

function NotFound() {
  const { t } = useApp();
  return (
    <main className="shell page-empty" id="main" data-testid="not-found">
      <span className="eyebrow">404</span>
      <h1>{t.notFoundTitle}</h1>
      <p>{t.notFoundBody}</p>
      <a className="btn btn-primary" href="#/">
        {t.navHome}
      </a>
    </main>
  );
}

export default function App() {
  const route = useRoute();
  const { t, toast, wipeDeviceData } = useApp();
  const routeKey =
    route.name === 'legal'
      ? `legal:${route.key}`
      : route.name === 'report'
        ? route.mode === 'sample'
          ? `report:sample:${route.productId}`
          : `report:live:${route.token}`
        : route.name === 'oracle'
          ? `oracle:${route.kind ?? 'hub'}`
          : route.name;

  // Each route starts at the top of the page (hash navigation keeps the old scroll position otherwise).
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [routeKey]);

  const onWipe = (): void => {
    const hadChart = wipeDeviceData();
    if (route.name === 'result' || (hadChart && route.name === 'home')) {
      navigate('/');
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        {t.navChart}
      </a>
      <Header />
      {route.name === 'home' && <HomePage />}
      {route.name === 'result' && <ResultPage />}
      {route.name === 'oracle' && route.kind === null && <OracleHubPage />}
      {route.name === 'oracle' && route.kind === 'obanggi' && <ObanggiPage />}
      {route.name === 'oracle' && route.kind === 'rice' && <RicePage />}
      {route.name === 'oracle' && route.kind === 'yut' && <YutPage />}
      {route.name === 'report' && (
        <ReportPage
          route={route.mode === 'sample' ? { mode: 'sample', productId: route.productId } : { mode: 'live', token: route.token }}
        />
      )}
      {route.name === 'legal' && <LegalPage legalKey={route.key} />}
      {route.name === 'notfound' && <NotFound />}
      <Footer onWipe={onWipe} />
      {toast && (
        <div className="toast" role="status" aria-live="polite" data-testid="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
