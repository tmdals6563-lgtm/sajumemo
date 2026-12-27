import { loadEnv } from 'vite';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

/**
 * Production CSP (Security Principle #4).
 *
 * - Without VITE_API_BASE_URL the app is 100% on-device: `connect-src 'none'`, so no fetch /
 *   XHR / WebSocket / beacon can leave the page, even by accident.
 * - With VITE_API_BASE_URL set (M2 report server), `connect-src` is widened to `'self'` plus
 *   the exact API origin only — nothing else.
 * - `style-src 'self' 'unsafe-inline'`: React sets element style attributes (bar widths).
 * - `frame-ancestors` is intentionally omitted: browsers ignore it in a <meta> tag.
 */
export function buildProductionCsp(apiBaseUrl = ''): string {
  const raw = apiBaseUrl.trim();
  let connect = "connect-src 'none'";
  if (raw) {
    try {
      const origin = new URL(raw).origin;
      if (origin.startsWith('https://') || origin.startsWith('http://localhost')) {
        connect = `connect-src 'self' ${origin}`;
      }
    } catch {
      /* malformed value: stay on the strictest policy */
    }
  }
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    connect,
    "media-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
}

export const PRODUCTION_CSP = buildProductionCsp('');

function cspPlugin(csp: string): Plugin {
  return {
    name: 'sajumemo-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<!--CSP-->',
        `<meta http-equiv="Content-Security-Policy" content="${csp}" />`,
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const csp = buildProductionCsp(env.VITE_API_BASE_URL || process.env.VITE_API_BASE_URL || '');
  return {
    base: '/sajumemo/',
    plugins: [react(), cspPlugin(csp)],
    build: {
      target: 'es2022',
      sourcemap: false,
      chunkSizeWarningLimit: 900,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts', 'api/**/*.test.ts'],
    },
  };
});
