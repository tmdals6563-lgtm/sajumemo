/**
 * Cloudflare Worker environment (M2). Every value comes from `wrangler secret put` / `[vars]`
 * in the host dashboard — never from the repository. See api/wrangler.toml.example and
 * docs/M2_SETUP_GUIDE.md.
 */
export interface Env {
  /** Supabase project URL, e.g. https://abcd.supabase.co */
  SUPABASE_URL?: string;
  /** Supabase service_role key. Server-only. Bypasses RLS — never expose to the browser. */
  SUPABASE_SERVICE_ROLE_KEY?: string;

  /** 'openai' | 'anthropic' | 'gemini'. When omitted, the first configured provider is used. */
  LLM_PROVIDER?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_MODEL?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;

  /** Resend transactional email (report link delivery). */
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;

  /** Lemon Squeezy webhook signing secret (X-Signature HMAC-SHA256). */
  LEMONSQUEEZY_WEBHOOK_SECRET?: string;
  /** Variant id → product map, one env var per product. */
  LEMONSQUEEZY_VARIANT_ID_NEWYEAR2027?: string;
  LEMONSQUEEZY_VARIANT_ID_FULL?: string;
  LEMONSQUEEZY_VARIANT_ID_COUPLE?: string;
  LEMONSQUEEZY_VARIANT_ID_BUNDLE?: string;

  /** Comma-separated browser origins allowed by CORS. Default: the GitHub Pages site. */
  ALLOWED_ORIGINS?: string;
  /** Public site URL used in emailed report links. Default: https://tmdals6563-lgtm.github.io/sajumemo */
  SITE_URL?: string;
  /** Days a report is kept before expiring (410). Default 30. */
  REPORT_TTL_DAYS?: string;

  /** Free public AI reports allowed per IP per day (KST calendar day). Default 5. */
  FREE_REPORT_DAILY_LIMIT?: string;
}

export const DEFAULT_ALLOWED_ORIGINS = 'https://tmdals6563-lgtm.github.io';
export const DEFAULT_SITE_URL = 'https://tmdals6563-lgtm.github.io/sajumemo';
export const DEFAULT_TTL_DAYS = 30;
export const DEFAULT_FREE_REPORT_DAILY_LIMIT = 5;

export function freeReportDailyLimit(env: Env): number {
  const n = Number(env.FREE_REPORT_DAILY_LIMIT);
  return Number.isFinite(n) && n >= 1 && n <= 100 ? Math.floor(n) : DEFAULT_FREE_REPORT_DAILY_LIMIT;
}

export function ttlDays(env: Env): number {
  const n = Number(env.REPORT_TTL_DAYS);
  return Number.isFinite(n) && n >= 1 && n <= 365 ? Math.floor(n) : DEFAULT_TTL_DAYS;
}

export function siteUrl(env: Env): string {
  const raw = (env.SITE_URL || DEFAULT_SITE_URL).trim();
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

export function allowedOrigins(env: Env): string[] {
  return (env.ALLOWED_ORIGINS || DEFAULT_ALLOWED_ORIGINS)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function variantProductMap(env: Env): Record<string, 'newyear2027' | 'full' | 'couple' | 'bundle'> {
  const map: Record<string, 'newyear2027' | 'full' | 'couple' | 'bundle'> = {};
  const pairs: Array<[string | undefined, 'newyear2027' | 'full' | 'couple' | 'bundle']> = [
    [env.LEMONSQUEEZY_VARIANT_ID_NEWYEAR2027, 'newyear2027'],
    [env.LEMONSQUEEZY_VARIANT_ID_FULL, 'full'],
    [env.LEMONSQUEEZY_VARIANT_ID_COUPLE, 'couple'],
    [env.LEMONSQUEEZY_VARIANT_ID_BUNDLE, 'bundle'],
  ];
  for (const [variant, productId] of pairs) {
    const key = (variant || '').trim();
    if (key) map[key] = productId;
  }
  return map;
}
