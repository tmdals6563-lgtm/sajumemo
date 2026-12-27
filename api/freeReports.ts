/**
 * SajuMemo — free public AI report endpoint (POST /api/reports/free).
 *
 * Free + ads launch model: no payment, no email required. The caller sends only the
 * sanitized chart payload (validated again here) and receives back a fresh capability
 * token, its report link and the JSON report body in one response.
 *
 * Cost / abuse defence:
 *  1. Origin must be present and in ALLOWED_ORIGINS (403 otherwise).
 *  2. Strict body schema + size limit + sanitized-chart re-validation (no PII reaches the LLM).
 *  3. Per-IP daily quota, keyed by an HMAC of the IP (never the raw IP): an in-memory
 *     limiter for the current isolate plus a database count of today's free rows for the
 *     same IP hash so other isolates / cold starts cannot bypass it.
 *  4. Result cache: (product, lang, chart hash) → existing ready report JSON is copied into
 *     the caller's own new report row (new token) without calling the LLM again. The cache
 *     key lives in reports.provider_order_id (`freecache:v1:<sha256>`), which already has
 *     a unique index; cached rows are sanitized-chart-only and carry no personal data.
 *  5. Optional Resend email of the link: never stored, and never a reason to fail the
 *     request (missing RESEND_API_KEY → emailStatus "skipped").
 */
import type { SanitizedChartPayload } from '../src/engine/payload';
import type { Lang } from '../src/engine/types';
import { isLang, isProductId, type ProductId, type ReportContent } from '../src/report/schema';
import { isValidEmail, sendFreeReportLinkEmail, type ReportEmailInput } from './_shared/email';
import { allowedOrigins, freeReportDailyLimit, siteUrl, ttlDays, type Env } from './_shared/env';
import {
  clientIp,
  errorResponse,
  hmacSha256Hex,
  isRecord,
  jsonResponse,
  onlyKeys,
  readJsonBody,
  type JsonValue,
} from './_shared/http';
import { callLlm, LlmError, resolveProvider, type LlmRequest, type LlmResult } from './_shared/llm';
import { buildReportUserMessage, buildSystemPrompt } from './_shared/prompts';
import { checkRateLimit, releaseRateLimit } from './_shared/rateLimit';
import { isValidReportObject, parseReportContent, ReportValidationError } from './_shared/reportContent';
import { assertSanitizedChartPayload, PayloadRejectedError } from './_shared/sanitized';
import { SupabaseError, type ReportRow, type ReportStore } from './_shared/store';
import { generateAccessToken, hashAccessToken, sha256Hex } from './_shared/token';
import { PRODUCT_NAMES } from './webhooks/lemonsqueezy';

export type FreeReportEmailStatus = 'sent' | 'skipped' | 'failed';
export type SendFreeEmail = (env: Env, input: ReportEmailInput) => Promise<{ id: string }>;

export interface FreeReportDeps {
  store: ReportStore;
  callLlm?: (env: Env, req: LlmRequest) => Promise<LlmResult>;
  /** Optional: send the report link email (Resend). Used only when RESEND_API_KEY is set. */
  sendFreeEmail?: SendFreeEmail;
  now?: () => number;
}

const MAX_FREE_BODY_BYTES = 96 * 1024;
const FREE_REPORT_MAX_OUTPUT_TOKENS = 6000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const RATE_LIMIT_MESSAGE: Record<Lang, string> = {
  ko: '오늘 받을 수 있는 무료 리포트 횟수를 모두 썼어요. 내일 다시 시도해 주세요.',
  en: 'You have used all of your free reports for today. Please try again tomorrow.',
  ja: '本日の無料レポートの回数を使い切りました。明日もう一度お試しください。',
};

function llm(deps: FreeReportDeps): (env: Env, req: LlmRequest) => Promise<LlmResult> {
  return deps.callLlm ?? ((env, req) => callLlm(env, req));
}

function nowMs(deps: FreeReportDeps): number {
  return (deps.now ?? Date.now)();
}

/** Deterministic JSON (object keys sorted) so the cache hash does not depend on key order. */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v)).join(',')}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(',')}}`;
}

/** KST calendar day (YYYY-MM-DD) for a UTC timestamp — the daily quota resets at KST midnight. */
function kstDayKey(nowMsValue: number): string {
  return new Date(nowMsValue + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** UTC epoch ms of the next KST midnight after nowMsValue. */
function nextKstMidnightMs(nowMsValue: number): number {
  const kst = nowMsValue + KST_OFFSET_MS;
  const nextKstDay = (Math.floor(kst / DAY_MS) + 1) * DAY_MS;
  return nextKstDay - KST_OFFSET_MS;
}

function quotaExceeded(request: Request, env: Env, lang: Lang, limit: number, retryAfterSeconds: number): Response {
  return jsonResponse(
    request,
    env,
    429,
    {
      error: 'rate_limited',
      message: RATE_LIMIT_MESSAGE[lang],
      limit,
      retryAfterSeconds,
    },
    { 'retry-after': String(retryAfterSeconds) },
  );
}

function storeError(request: Request, env: Env, error: unknown): Response {
  if (error instanceof SupabaseError) {
    return errorResponse(request, env, 503, 'storage_unavailable', 'The report service is temporarily unavailable.');
  }
  return errorResponse(request, env, 500, 'internal_error', 'Something went wrong on the server.');
}

type CacheLookup =
  | { kind: 'miss' }
  | { kind: 'in_progress' }
  | { kind: 'hit'; row: ReportRow };

function isUsableReadyCache(row: ReportRow, now: number, productId: ProductId, lang: Lang): boolean {
  if (row.deleted_at !== null || row.status !== 'ready' || !row.report_json) return false;
  if (Date.parse(row.expires_at) <= now) return false;
  return isValidReportObject(row.report_json, { productId, lang });
}

/** Cache entry keyed by (product, lang, chart hash). Stale / failed entries are removed. */
async function findCache(deps: FreeReportDeps, cacheKey: string, now: number, productId: ProductId, lang: Lang): Promise<CacheLookup> {
  const row = await deps.store.findReportByOrderId(cacheKey);
  if (!row) return { kind: 'miss' };
  if (isUsableReadyCache(row, now, productId, lang)) return { kind: 'hit', row };
  const expired = Date.parse(row.expires_at) <= now;
  // Reaching this point with a ready row means it failed validation → treat as stale too.
  const stuckTooLong =
    (row.status === 'pending' || row.status === 'generating') && Date.parse(row.updated_at) <= now - 10 * 60 * 1000;
  const stale =
    row.deleted_at !== null || row.status === 'deleted' || row.status === 'failed' || row.status === 'ready' || expired || stuckTooLong;
  if (stale) {
    await deps.store.deleteReport(row.id);
    return { kind: 'miss' };
  }
  // pending / generating (recent) → another request is building this exact report right now.
  return { kind: 'in_progress' };
}

export async function handleCreateFreeReport(request: Request, env: Env, deps: FreeReportDeps): Promise<Response> {
  // 1) Strict origin gate — a browser POST from anywhere else is refused outright (not just CORS-hidden).
  const origin = request.headers.get('origin');
  if (!origin || !allowedOrigins(env).includes(origin)) {
    return errorResponse(request, env, 403, 'origin_not_allowed', 'This origin is not allowed.');
  }

  // 2) Body: bounded JSON, strict keys, chart / product / lang / email re-validated.
  const body = await readJsonBody(request, MAX_FREE_BODY_BYTES);
  if (!body.ok) return errorResponse(request, env, body.status, body.code, body.message);
  if (!isRecord(body.value)) {
    return errorResponse(request, env, 400, 'invalid_request', 'Body must be a JSON object.');
  }
  const extraKey = onlyKeys(body.value, ['chart', 'partnerChart', 'productId', 'lang', 'email']);
  if (extraKey) {
    return errorResponse(request, env, 422, 'payload_rejected', `Unexpected field "${extraKey}". Only calculated chart data is accepted.`);
  }

  let lang: Lang = 'ko';
  if (body.value.lang !== undefined && body.value.lang !== null) {
    if (!isLang(body.value.lang)) return errorResponse(request, env, 422, 'invalid_lang', 'Unknown language.');
    lang = body.value.lang;
  }

  let productId: ProductId = 'full';
  if (body.value.productId !== undefined && body.value.productId !== null) {
    if (!isProductId(body.value.productId)) return errorResponse(request, env, 422, 'invalid_product', 'Unknown product.');
    productId = body.value.productId;
  }

  const chartInput = body.value.chart;
  try {
    assertSanitizedChartPayload(chartInput);
  } catch (error) {
    if (error instanceof PayloadRejectedError) return errorResponse(request, env, 422, 'payload_rejected', error.message);
    throw error;
  }
  const chart = chartInput as SanitizedChartPayload;

  let partnerChart: SanitizedChartPayload | null = null;
  if (body.value.partnerChart !== undefined && body.value.partnerChart !== null) {
    try {
      assertSanitizedChartPayload(body.value.partnerChart);
    } catch (error) {
      if (error instanceof PayloadRejectedError) return errorResponse(request, env, 422, 'payload_rejected', error.message);
      throw error;
    }
    partnerChart = body.value.partnerChart as SanitizedChartPayload;
  }
  if (productId === 'couple' && !partnerChart) {
    return errorResponse(request, env, 422, 'payload_rejected', 'A partner chart is required for the couple product.');
  }
  if (productId !== 'couple' && partnerChart) {
    return errorResponse(request, env, 422, 'payload_rejected', 'A partner chart is only accepted for the couple product.');
  }

  let email: string | null = null;
  if (body.value.email !== undefined && body.value.email !== null && body.value.email !== '') {
    if (!isValidEmail(body.value.email)) {
      return errorResponse(request, env, 422, 'invalid_email', 'Email address is not valid.');
    }
    email = body.value.email;
  }

  // LLM must be configured before any work is stored or quota is spent.
  const resolved = resolveProvider(env);
  if (!resolved) {
    return errorResponse(request, env, 503, 'llm_not_configured', 'The AI provider is not configured on the server.');
  }

  // 3) Per-IP daily quota — IP is HMAC-hashed with the server key, never stored raw.
  const now = nowMs(deps);
  const limit = freeReportDailyLimit(env);
  const day = kstDayKey(now);
  const ip = clientIp(request);
  const ipHash = (await hmacSha256Hex(resolved.apiKey, `sajumemo:free-ip:${day}:${ip}`)).slice(0, 32);
  const quotaMarker = `free-ip:${day}:${ipHash}`;
  const nextMidnight = nextKstMidnightMs(now);
  const windowMs = Math.max(1000, nextMidnight - now);
  const retryAfterSeconds = Math.max(1, Math.ceil((nextMidnight - now) / 1000));
  const quotaBucketKey = `free-ip:${quotaMarker}`;

  const memLimit = checkRateLimit(quotaBucketKey, limit, windowMs, now);
  if (!memLimit.allowed) {
    return quotaExceeded(request, env, lang, limit, retryAfterSeconds);
  }

  let dbCountBefore: number;
  try {
    dbCountBefore = await deps.store.countReportsByProviderEventId(quotaMarker);
  } catch (error) {
    releaseRateLimit(quotaBucketKey, now);
    return storeError(request, env, error);
  }
  if (dbCountBefore >= limit) {
    releaseRateLimit(quotaBucketKey, now);
    return quotaExceeded(request, env, lang, limit, retryAfterSeconds);
  }

  // 4) Cost defence: cache key = (product, lang, canonical chart + partner chart hash).
  const chartHash = await sha256Hex(
    stableStringify({ productId, lang, chart, partnerChart: partnerChart ?? null }),
  );
  const cacheKey = `freecache:v1:${chartHash}`;
  const days = ttlDays(env);

  const deliver = async (url: string): Promise<FreeReportEmailStatus> => {
    if (!email) return 'skipped';
    if (!env.RESEND_API_KEY) return 'skipped';
    try {
      const send = deps.sendFreeEmail ?? ((e: Env, input: ReportEmailInput) => sendFreeReportLinkEmail(e, input));
      await send(env, { to: email, lang, productName: PRODUCT_NAMES[lang][productId], url, ttlDays: days });
      return 'sent';
    } catch {
      return 'failed';
    }
  };

  const finalizeQuota = async (row: ReportRow, extra: Record<string, unknown>, status: number, emailUrl: string): Promise<Response> => {
    let total: number;
    try {
      total = await deps.store.countReportsByProviderEventId(quotaMarker);
    } catch (error) {
      try {
        await deps.store.deleteReport(row.id);
      } catch {
        /* best effort */
      }
      releaseRateLimit(quotaBucketKey, now);
      return storeError(request, env, error);
    }
    if (total > limit) {
      // A concurrent request filled the last slot — undo this row and refuse.
      try {
        await deps.store.deleteReport(row.id);
      } catch {
        /* best effort */
      }
      releaseRateLimit(quotaBucketKey, now);
      return quotaExceeded(request, env, lang, limit, retryAfterSeconds);
    }
    const emailStatus = await deliver(emailUrl);
    return jsonResponse(request, env, status, {
      ...extra,
      emailStatus,
      rateLimit: { limit, remaining: Math.max(0, limit - total), resetAt: new Date(nextMidnight).toISOString() },
    });
  };

  const serveCached = async (cacheRow: ReportRow): Promise<Response> => {
    const content = cacheRow.report_json as ReportContent;
    const token = generateAccessToken();
    const tokenHash = await hashAccessToken(token);
    const expiresAt = new Date(now + days * DAY_MS).toISOString();
    let copy: ReportRow | null;
    try {
      copy = await deps.store.insertReport({
        access_token_hash: tokenHash,
        product_id: productId,
        lang,
        followup_remaining: 0,
        followup_total: 1,
        provider_order_id: null,
        provider_event_id: quotaMarker,
        expires_at: expiresAt,
      });
    } catch (error) {
      releaseRateLimit(quotaBucketKey, now);
      return storeError(request, env, error);
    }
    let saved: ReportRow | null;
    try {
      saved = await deps.store.updateReport(copy.id, {
        status: 'ready',
        chart_snapshot: chart,
        partner_chart_snapshot: partnerChart,
        report_json: content,
      });
    } catch (error) {
      try {
        await deps.store.deleteReport(copy.id);
      } catch {
        /* best effort */
      }
      releaseRateLimit(quotaBucketKey, now);
      return storeError(request, env, error);
    }
    if (!saved) {
      releaseRateLimit(quotaBucketKey, now);
      return errorResponse(request, env, 500, 'internal_error', 'Something went wrong on the server.');
    }
    const url = `${siteUrl(env)}/#/report/${token}`;
    return finalizeQuota(
      saved,
      {
        status: 'ready',
        productId,
        lang,
        token,
        url,
        report: content as unknown as JsonValue,
        cached: true,
        followupRemaining: 0,
        followupTotal: 1,
        createdAt: saved.created_at,
        expiresAt,
      },
      200,
      url,
    );
  };

  let cache: CacheLookup;
  try {
    cache = await findCache(deps, cacheKey, now, productId, lang);
  } catch (error) {
    releaseRateLimit(quotaBucketKey, now);
    return storeError(request, env, error);
  }
  if (cache.kind === 'hit') return serveCached(cache.row);
  if (cache.kind === 'in_progress') {
    releaseRateLimit(quotaBucketKey, now);
    return errorResponse(request, env, 409, 'generation_in_progress', 'This report is already being generated. Try again shortly.');
  }

  // 5) Cache miss: create the caller's own report row (it also owns the cache slot via provider_order_id).
  const token = generateAccessToken();
  const tokenHash = await hashAccessToken(token);
  const expiresAt = new Date(now + days * DAY_MS).toISOString();
  let fresh: ReportRow;
  try {
    fresh = await deps.store.insertReport({
      access_token_hash: tokenHash,
      product_id: productId,
      lang,
      followup_remaining: 0,
      followup_total: 1,
      provider_order_id: cacheKey,
      provider_event_id: quotaMarker,
      expires_at: expiresAt,
    });
  } catch (error) {
    if (error instanceof SupabaseError && error.status === 409) {
      // Another request created the cache slot between our lookup and insert.
      try {
        const again = await findCache(deps, cacheKey, now, productId, lang);
        if (again.kind === 'hit') return serveCached(again.row);
      } catch (inner) {
        releaseRateLimit(quotaBucketKey, now);
        return storeError(request, env, inner);
      }
      releaseRateLimit(quotaBucketKey, now);
      return errorResponse(request, env, 409, 'generation_in_progress', 'This report is already being generated. Try again shortly.');
    }
    releaseRateLimit(quotaBucketKey, now);
    return storeError(request, env, error);
  }

  // Claim the row (and check the quota again now that our row exists).
  let claimed: ReportRow | null;
  try {
    claimed = await deps.store.updateReport(
      fresh.id,
      { status: 'generating', chart_snapshot: chart, partner_chart_snapshot: partnerChart },
      'pending',
    );
  } catch (error) {
    try {
      await deps.store.deleteReport(fresh.id);
    } catch {
      /* best effort */
    }
    releaseRateLimit(quotaBucketKey, now);
    return storeError(request, env, error);
  }
  if (!claimed) {
    releaseRateLimit(quotaBucketKey, now);
    return errorResponse(request, env, 409, 'generation_in_progress', 'This report is already being generated. Try again shortly.');
  }

  // Quota re-check with our row present — before spending an LLM call.
  try {
    const totalAfterClaim = await deps.store.countReportsByProviderEventId(quotaMarker);
    if (totalAfterClaim > limit) {
      try {
        await deps.store.deleteReport(fresh.id);
      } catch {
        /* best effort */
      }
      releaseRateLimit(quotaBucketKey, now);
      return quotaExceeded(request, env, lang, limit, retryAfterSeconds);
    }
  } catch (error) {
    try {
      await deps.store.deleteReport(fresh.id);
    } catch {
      /* best effort */
    }
    releaseRateLimit(quotaBucketKey, now);
    return storeError(request, env, error);
  }

  const run = llm(deps);
  try {
    const result = await run(env, {
      system: buildSystemPrompt(lang, productId),
      user: buildReportUserMessage({ productId, lang, chart, partnerChart }),
      maxOutputTokens: FREE_REPORT_MAX_OUTPUT_TOKENS,
    });
    const content: ReportContent = parseReportContent(result.text, { productId, lang });
    const saved = await deps.store.updateReport(fresh.id, { report_json: content, status: 'ready' });
    if (!saved) throw new SupabaseError(500, 'Report row disappeared during generation.');
    const url = `${siteUrl(env)}/#/report/${token}`;
    return finalizeQuota(
      saved,
      {
        status: 'ready',
        productId,
        lang,
        token,
        url,
        report: content as unknown as JsonValue,
        cached: false,
        followupRemaining: 0,
        followupTotal: 1,
        createdAt: saved.created_at,
        expiresAt,
      },
      201,
      url,
    );
  } catch (error) {
    // Failed generation never costs the visitor quota or a cache slot.
    try {
      await deps.store.deleteReport(fresh.id);
    } catch {
      /* best effort */
    }
    releaseRateLimit(quotaBucketKey, now);
    if (error instanceof ReportValidationError) {
      return errorResponse(request, env, 502, 'llm_invalid_output', 'The generated report failed validation. Please try again.');
    }
    if (error instanceof LlmError) {
      if (error.code === 'not_configured') {
        return errorResponse(request, env, 503, 'llm_not_configured', 'The AI provider is not configured on the server.');
      }
      if (error.code === 'timeout') {
        return errorResponse(request, env, 504, 'llm_timeout', 'The AI provider took too long. Please try again.');
      }
      return errorResponse(request, env, 502, 'llm_failed', 'The AI provider could not generate the report. Please try again.');
    }
    return storeError(request, env, error);
  }
}
