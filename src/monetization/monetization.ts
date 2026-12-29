/**
 * Support (Buy Me a Coffee / Ko-fi) and affiliate slot settings for the free + ads model.
 *
 * Everything here is build-time and optional: with no env values nothing renders a link,
 * no outbound request is made, and the page stays exactly as private as before.
 * See docs/MONETIZATION_GUIDE.md.
 */

export type DonateProvider = 'buymeacoffee' | 'kofi';
export type AffiliatePartner = 'coupang' | 'aliexpress' | 'custom';
export const AFFILIATE_PARTNERS: readonly AffiliatePartner[] = ['coupang', 'aliexpress', 'custom'];

export interface DonateConfig {
  provider: DonateProvider | null;
  /** Page slug, e.g. `sajumemo`. */
  handle: string;
  /** https URL of the support page; empty while not configured. */
  url: string;
}

export interface AffiliateConfig {
  /** True only when a well-formed https affiliate link is configured. */
  enabled: boolean;
  url: string;
  partner: AffiliatePartner;
}

/**
 * Default Coupang Partners link (public, not a secret — baked into the public page).
 * A build-time `VITE_AFFILIATE_URL` / `VITE_AFFILIATE_PARTNER` overrides it, and
 * `VITE_AFFILIATE_URL=off` turns the affiliate slot back into a hidden marker.
 */
export const DEFAULT_AFFILIATE_URL = 'https://link.coupang.com/a/jRT0TreKcK';
export const DEFAULT_AFFILIATE_PARTNER: AffiliatePartner = 'coupang';

const AFFILIATE_OFF_RE = /^(off|none|disabled)$/i;
const HANDLE_RE = /^[A-Za-z0-9_-]{2,40}$/;

function isHttpsUrl(raw: string): boolean {
  try {
    return new URL(raw).protocol === 'https:';
  } catch {
    return false;
  }
}

export function resolveDonateConfig(env: Record<string, string | undefined>): DonateConfig {
  const bmc = (env.VITE_BUYMEACOFFEE_ID ?? '').trim();
  if (HANDLE_RE.test(bmc)) {
    return { provider: 'buymeacoffee', handle: bmc, url: `https://www.buymeacoffee.com/${bmc}` };
  }
  const kofi = (env.VITE_KOFI_ID ?? '').trim();
  if (HANDLE_RE.test(kofi)) {
    return { provider: 'kofi', handle: kofi, url: `https://ko-fi.com/${kofi}` };
  }
  return { provider: null, handle: '', url: '' };
}

export function resolveAffiliateConfig(env: Record<string, string | undefined>): AffiliateConfig {
  const rawUrl = (env.VITE_AFFILIATE_URL ?? '').trim();
  const rawPartner = (env.VITE_AFFILIATE_PARTNER ?? '').trim().toLowerCase();
  if (AFFILIATE_OFF_RE.test(rawUrl)) return { enabled: false, url: '', partner: 'custom' };
  if (!rawUrl) {
    return { enabled: true, url: DEFAULT_AFFILIATE_URL, partner: DEFAULT_AFFILIATE_PARTNER };
  }
  const partner: AffiliatePartner = (AFFILIATE_PARTNERS as readonly string[]).includes(rawPartner)
    ? (rawPartner as AffiliatePartner)
    : 'custom';
  if (!isHttpsUrl(rawUrl)) return { enabled: false, url: '', partner };
  return { enabled: true, url: rawUrl, partner };
}

export type AffiliatePlacement = 'result' | 'oracle';
export const AFFILIATE_PLACEMENTS: readonly AffiliatePlacement[] = ['result', 'oracle'];
