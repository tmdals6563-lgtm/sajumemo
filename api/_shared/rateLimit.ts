/**
 * Best-effort in-memory fixed-window rate limiter for the Worker isolate.
 *
 * Cloudflare runs many isolates, so this is a first line of defence (per token / per IP) and
 * not a global quota. Supabase-side constraints (followup_remaining, unique token hash) remain
 * the authoritative limits.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(key: string, limit: number, windowMs: number, nowMs: number = Date.now()): RateLimitResult {
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    if (buckets.size >= MAX_BUCKETS) prune(nowMs);
    buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
  }
  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, remaining: limit - existing.count, retryAfterSeconds: 0 };
}

/**
 * Gives back one unit consumed by checkRateLimit (for example when a generation failed
 * before the caller got anything). Never lowers the count below zero.
 */
export function releaseRateLimit(key: string, nowMs: number = Date.now()): void {
  const existing = buckets.get(key);
  if (!existing) return;
  if (existing.resetAt <= nowMs) return;
  existing.count -= 1;
  if (existing.count <= 0) buckets.delete(key);
}

function prune(nowMs: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= nowMs) buckets.delete(key);
  }
  // Still full: drop the oldest entries (Map preserves insertion order).
  while (buckets.size >= MAX_BUCKETS) {
    const first = buckets.keys().next().value;
    if (first === undefined) break;
    buckets.delete(first);
  }
}

export function resetRateLimits(): void {
  buckets.clear();
}

export const RATE_LIMITS = {
  /** POST /api/reports (generation is expensive) — per IP, per hour. */
  reportCreate: { limit: 10, windowMs: 60 * 60 * 1000 },
  /** POST /api/reports/:token/followups — per token, per minute. */
  followupPerToken: { limit: 10, windowMs: 60 * 1000 },
  /** POST /api/reports/:token/followups — per IP, per minute. */
  followupPerIp: { limit: 30, windowMs: 60 * 1000 },
  /** Token-guessing guard on GET/DELETE/POST with a token — per IP, per minute. */
  tokenLookupPerIp: { limit: 120, windowMs: 60 * 1000 },
  /** POST /api/reports/free — per IP-hash, per KST calendar day (limit from FREE_REPORT_DAILY_LIMIT). */
  freeReportPerIpDaily: { limit: 5, windowMs: 24 * 60 * 60 * 1000 },
} as const;
