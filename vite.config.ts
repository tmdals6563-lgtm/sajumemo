import { loadEnv } from 'vite';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { buildProductionCsp } from './src/ads/csp.ts';

export { buildProductionCsp };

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
  const csp = buildProductionCsp(
    env.VITE_API_BASE_URL || process.env.VITE_API_BASE_URL || '',
    env.VITE_ADSENSE_CLIENT || process.env.VITE_ADSENSE_CLIENT || '',
  );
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
