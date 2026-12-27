import { useEffect, useState } from 'react';
import { LEGAL_KEYS, type LegalKey } from './content/legal';
import { PRODUCT_IDS, type ProductId } from './report/schema';

export type Route =
  | { name: 'home' }
  | { name: 'result' }
  | { name: 'report'; mode: 'sample'; productId: ProductId }
  | { name: 'report'; mode: 'live'; token: string }
  | { name: 'legal'; key: LegalKey }
  | { name: 'notfound' };

export type RoutePath =
  | '/'
  | '/result'
  | `/legal/${LegalKey}`
  | `/report/sample/${ProductId}`
  | `/report/${string}`;

export function parseRoute(hash: string): Route {
  const clean = hash.replace(/^#/, '').replace(/\/+$/, '');
  if (clean === '' || clean === '/') return { name: 'home' };
  if (clean === '/result') return { name: 'result' };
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
