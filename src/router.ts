import { useEffect, useState } from 'react';
import { LEGAL_KEYS, type LegalKey } from './content/legal';
import { PRODUCT_IDS, type ProductId } from './report/schema';

export type OracleKind = 'obanggi' | 'rice' | 'yut';

export type Route =
  | { name: 'home' }
  | { name: 'result' }
  | { name: 'oracle'; kind: OracleKind | null }
  | { name: 'report'; mode: 'sample'; productId: ProductId }
  | { name: 'report'; mode: 'live'; token: string }
  | { name: 'legal'; key: LegalKey }
  | { name: 'notfound' };

export type RoutePath =
  | '/'
  | '/result'
  | '/oracle'
  | `/oracle/${OracleKind}`
  | `/legal/${LegalKey}`
  | `/report/sample/${ProductId}`
  | `/report/${string}`;

export function parseRoute(hash: string): Route {
  const clean = hash.replace(/^#/, '').replace(/\/+$/, '');
  if (clean === '' || clean === '/') return { name: 'home' };
  if (clean === '/result') return { name: 'result' };
  if (clean === '/oracle') return { name: 'oracle', kind: null };
  const oracleMatch = /^\/oracle\/([a-z]+)$/.exec(clean);
  if (oracleMatch && ['obanggi', 'rice', 'yut'].includes(oracleMatch[1])) {
    return { name: 'oracle', kind: oracleMatch[1] as OracleKind };
  }
  const legalMatch = /^\/legal\/([a-z]+)$/.exec(clean);
  if (legalMatch && (LEGAL_KEYS as string[]).includes(legalMatch[1])) {
    return { name: 'legal', key: legalMatch[1] as LegalKey };
  }
  const sampleMatch = /^\/report\/sample\/([a-z0-9]+)$/.exec(clean);
  if (sampleMatch && (PRODUCT_IDS as string[]).includes(sampleMatch[1])) {
    return { name: 'report', mode: 'sample', productId: sampleMatch[1] as ProductId };
  }
  const liveMatch = /^\/report\/([A-Za-z0-9_-]{16,64})$/.exec(clean);
  if (liveMatch) {
    return { name: 'report', mode: 'live', token: liveMatch[1] };
  }
  return { name: 'notfound' };
}

export function navigate(path: RoutePath): void {
  window.location.hash = `#${path}`;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = (): void => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
