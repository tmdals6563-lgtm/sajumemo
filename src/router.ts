import { useEffect, useState } from 'react';
import { LEGAL_KEYS, type LegalKey } from './content/legal';

export type Route =
  | { name: 'home' }
  | { name: 'result' }
  | { name: 'legal'; key: LegalKey }
  | { name: 'notfound' };

export function parseRoute(hash: string): Route {
  const clean = hash.replace(/^#/, '').replace(/\/+$/, '');
  if (clean === '' || clean === '/') return { name: 'home' };
  if (clean === '/result') return { name: 'result' };
  const legalMatch = /^\/legal\/([a-z]+)$/.exec(clean);
  if (legalMatch && (LEGAL_KEYS as string[]).includes(legalMatch[1])) {
    return { name: 'legal', key: legalMatch[1] as LegalKey };
  }
  return { name: 'notfound' };
}

export function navigate(path: '/' | '/result' | `/legal/${LegalKey}`): void {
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
