import { AD_CLIENT_RE } from './ads.ts';

/**
 * Extra origins the page may reach only when an AdSense client id is built in.
 * With ads off these never enter the policy, so the strict on-device policy is unchanged.
 */
const ADSENSE_SCRIPT = [
  'https://pagead2.googlesyndication.com',
  'https://*.googlesyndication.com',
  'https://googleads.g.doubleclick.net',
  'https://tpc.googlesyndication.com',
  'https://www.google.com',
  'https://adservice.google.com',
  'https://fundingchoicesmessages.google.com',
  'https://*.adtrafficquality.google',
];
const ADSENSE_CONNECT = [
  'https://pagead2.googlesyndication.com',
  'https://*.googlesyndication.com',
  'https://googleads.g.doubleclick.net',
  'https://*.google.com',
  'https://*.adtrafficquality.google',
];
const ADSENSE_IMG = [
  'https://pagead2.googlesyndication.com',
  'https://*.googlesyndication.com',
  'https://googleads.g.doubleclick.net',
  'https://*.gstatic.com',
];
const ADSENSE_FRAME = [
  'https://googleads.g.doubleclick.net',
  'https://tpc.googlesyndication.com',
  'https://*.google.com',
  'https://*.googlesyndication.com',
  'https://*.adtrafficquality.google',
];

const withHosts = (base: string, hosts: string[]): string => [base, ...hosts].join(' ');

/**
 * Production CSP (Security Principle #4).
 *
 * - Without VITE_API_BASE_URL the app is 100% on-device: `connect-src 'none'`, so no fetch /
 *   XHR / WebSocket / beacon can leave the page, even by accident.
 * - With VITE_API_BASE_URL set (report server), `connect-src` is widened to `'self'` plus the
 *   exact API origin only — nothing else.
 * - Without VITE_ADSENSE_CLIENT the ad origins are absent entirely (frame-src stays 'none').
 * - `style-src 'self' 'unsafe-inline'`: React sets element style attributes (bar widths).
 * - `frame-ancestors` is intentionally omitted: browsers ignore it in a <meta> tag.
 */
export function buildProductionCsp(apiBaseUrl = '', adsenseClient = ''): string {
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
  const adsOn = AD_CLIENT_RE.test(adsenseClient.trim());
  if (adsOn && connect === "connect-src 'none'") {
    connect = "connect-src 'none'";
  }
  const scriptSrc = adsOn ? withHosts("script-src 'self'", ADSENSE_SCRIPT) : "script-src 'self'";
  const imgSrc = adsOn ? withHosts("img-src 'self' data: blob:", ADSENSE_IMG) : "img-src 'self' data: blob:";
  const connectSrc = adsOn ? withHosts(connect.replace(/^connect-src\s+/, 'connect-src '), ADSENSE_CONNECT) : connect;
  const frameSrc = adsOn ? withHosts("frame-src 'self'", ADSENSE_FRAME) : "frame-src 'none'";
  const fontSrc = adsOn ? "font-src 'self' data:" : "font-src 'self'";
  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    imgSrc,
    fontSrc,
    connectSrc,
    "media-src 'none'",
    "object-src 'none'",
    frameSrc,
    "worker-src 'self'",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
}
