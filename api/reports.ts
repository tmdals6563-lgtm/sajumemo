/**
 * SajuMemo M2 — report API handlers (Cloudflare Worker; routed by api/worker.ts).
 *
 *   POST   /api/reports                    → generate a paid AI report from the sanitized chart
 *   GET    /api/reports/:token             → read a report (404 missing/deleted, 410 expired)
 *   POST   /api/reports/:token/followups   → atomic slot decrement + rate limit + LLM answer
 *   DELETE /api/reports/:token             → delete the report data immediately
 *
 * Security principles (docs/SECURITY_ARCHITECTURE.md):
 *  1. No client-side unlock: a report row exists only after a verified payment webhook created it
 *     with a 256-bit random token (stored hashed). Query flags are never consulted.
 *  2. Data minimisation: only the validated SanitizedChartPayload reaches the LLM prompt.
 *  3. Validation on every input; no secrets in responses; no request bodies in logs.
 */
import type { Env } from './_shared/env';
import {
  clientIp,
  errorResponse,
  isRecord,
  jsonResponse,
  onlyKeys,
  readJsonBody,
  type JsonValue,
} from './_shared/http';
import { callLlm, LlmError, type LlmRequest, type LlmResult } from './_shared/llm';
import { RATE_LIMITS, checkRateLimit } from './_shared/rateLimit';
import {
  buildFollowupSystemPrompt,
  buildFollowupUserMessage,
  buildReportUserMessage,
  buildSystemPrompt,
} from './_shared/prompts';
import {
  cleanText,
  parseFollowupAnswer,
  parseReportContent,
  ReportValidationError,
} from './_shared/reportContent';
import { assertSanitizedChartPayload, PayloadRejectedError } from './_shared/sanitized';
import { SupabaseError, type FollowupRow, type ReportRow, type ReportStore } from './_shared/store';
import { hashAccessToken, isValidTokenShape } from './_shared/token';
import type { SanitizedChartPayload } from '../src/engine/payload';
import type { ProductId, ReportContent } from '../src/report/schema';
import { isProductId } from '../src/report/schema';

export interface ReportDeps {
  store: ReportStore;
  callLlm?: (env: Env, req: LlmRequest) => Promise<LlmResult>;
  now?: () => number;
}

const MAX_REPORT_BODY_BYTES = 96 * 1024;
const MAX_FOLLOWUP_BODY_BYTES = 8 * 1024;
export const MAX_QUESTION_LENGTH = 300;

function llm(deps: ReportDeps): (env: Env, req: LlmRequest) => Promise<LlmResult> {
  return deps.callLlm ?? ((env, req) => callLlm(env, req));
}

function nowMs(deps: ReportDeps): number {
  return (deps.now ?? Date.now)();
}

type Lookup = { ok: true; row: ReportRow } | { ok: false; response: Response };

async function lookupByToken(
  request: Request,
  env: Env,
  deps: ReportDeps,
  token: string,
  options: { allowExpired?: boolean } = {},
): Promise<Lookup> {
  if (!isValidTokenShape(token)) {
    return { ok: false, response: errorResponse(request, env, 404, 'not_found', 'No report matches this link.') };
  }
  const hash = await hashAccessToken(token);
  let row: ReportRow | null;
  try {
    row = await deps.store.findReportByTokenHash(hash);
  } catch (error) {
    return { ok: false, response: storeError(request, env, error) };
  }
  if (!row) {
    return { ok: false, response: errorResponse(request, env, 404, 'not_found', 'No report matches this link.') };
  }
  if (row.deleted_at !== null || row.status === 'deleted') {
    return { ok: false, response: errorResponse(request, env, 410, 'deleted', 'This report was deleted.') };
  }
  if (!options.allowExpired && Date.parse(row.expires_at) <= nowMs(deps)) {
    return { ok: false, response: errorResponse(request, env, 410, 'expired', 'This report link has expired.') };
  }
  return { ok: true, row };
}

export function storeError(request: Request, env: Env, error: unknown): Response {
  if (error instanceof SupabaseError) {
    return errorResponse(request, env, 503, 'storage_unavailable', 'The report service is temporarily unavailable.');
  }
  return errorResponse(request, env, 500, 'internal_error', 'Something went wrong on the server.');
}

function rateLimited(request: Request, env: Env, retryAfterSeconds: number): Response {
  return errorResponse(request, env, 429, 'rate_limited', 'Too many requests. Please try again shortly.', {
    'retry-after': String(retryAfterSeconds),
  });
}

function publicFollowup(f: FollowupRow): Record<string, unknown> {
  return {
    id: f.id,
    question: f.question,
    answer: f.answer,
    evidenceTags: f.evidence_tags,
    status: f.status,
    createdAt: f.created_at,
  };
}

function reportCounts(row: ReportRow): { followupRemaining: number; followupTotal: number } {
  return { followupRemaining: row.followup_remaining, followupTotal: row.followup_total };
}

// ---------------------------------------------------------------------------------------------
// POST /api/reports
// ---------------------------------------------------------------------------------------------

export async function handleCreateReport(request: Request, env: Env, deps: ReportDeps): Promise<Response> {
  const ip = clientIp(request);
  const limit = checkRateLimit(`report-create:${ip}`, RATE_LIMITS.reportCreate.limit, RATE_LIMITS.reportCreate.windowMs, nowMs(deps));
  if (!limit.allowed) return rateLimited(request, env, limit.retryAfterSeconds);

  const body = await readJsonBody(request, MAX_REPORT_BODY_BYTES);
  if (!body.ok) return errorResponse(request, env, body.status, body.code, body.message);
  if (!isRecord(body.value)) {
    return errorResponse(request, env, 400, 'invalid_request', 'Body must be a JSON object.');
  }
  const extraKey = onlyKeys(body.value, ['token', 'chart', 'partnerChart', 'productId', 'lang']);
  if (extraKey) {
    return errorResponse(request, env, 422, 'payload_rejected', `Unexpected field "${extraKey}". Only calculated chart data is accepted.`);
  }

  const token = body.value.token;
  if (!isValidTokenShape(token)) {
    return errorResponse(request, env, 404, 'not_found', 'No report matches this link.');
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

  if (body.value.productId !== undefined && body.value.productId !== null) {
    if (!isProductId(body.value.productId)) {
      return errorResponse(request, env, 422, 'invalid_product', 'Unknown product.');
    }
  }

  const lookup = await lookupByToken(request, env, deps, token);
  if (!lookup.ok) return lookup.response;
  const row = lookup.row;

  if (body.value.productId !== undefined && body.value.productId !== null && body.value.productId !== row.product_id) {
    return errorResponse(request, env, 422, 'product_mismatch', 'This link was issued for a different product.');
  }
  if (body.value.lang !== undefined && body.value.lang !== null && body.value.lang !== row.lang) {
    return errorResponse(request, env, 422, 'lang_mismatch', 'This link was issued for a different language.');
  }
  if (row.product_id !== 'couple' && partnerChart) {
    return errorResponse(request, env, 422, 'payload_rejected', 'A partner chart is only accepted for the couple product.');
  }

  if (row.status === 'ready' && row.report_json) {
    return jsonResponse(request, env, 200, {
      status: 'ready',
      productId: row.product_id,
      lang: row.lang,
      report: row.report_json as unknown as JsonValue,
      ...reportCounts(row),
      alreadyGenerated: true,
    });
  }
  if (row.status === 'generating') {
    return errorResponse(request, env, 409, 'generation_in_progress', 'This report is already being generated. Try again shortly.');
  }
  if (row.status !== 'pending' && row.status !== 'failed') {
    return errorResponse(request, env, 409, 'invalid_state', 'This report cannot be generated right now.');
  }

  // Atomic claim: only one request can move pending/failed → generating.
  let claimed: ReportRow | null;
  try {
    claimed = await deps.store.updateReport(
      row.id,
      { status: 'generating', chart_snapshot: chart, partner_chart_snapshot: partnerChart },
      row.status,
    );
  } catch (error) {
    return storeError(request, env, error);
  }
  if (!claimed) {
    return errorResponse(request, env, 409, 'generation_in_progress', 'This report is already being generated.');
  }

  const run = llm(deps);
  try {
    const result = await run(env, {
      system: buildSystemPrompt(row.lang, row.product_id),
      user: buildReportUserMessage({ productId: row.product_id, lang: row.lang, chart, partnerChart }),
      maxOutputTokens: 4500,
    });
    const content: ReportContent = parseReportContent(result.text, { productId: row.product_id, lang: row.lang });
    const saved = await deps.store.updateReport(row.id, { report_json: content, status: 'ready' });
    return jsonResponse(request, env, 201, {
      status: 'ready',
      productId: row.product_id,
      lang: row.lang,
      report: content as unknown as JsonValue,
      ...reportCounts(saved ?? claimed),
    });
  } catch (error) {
    // Release the claim so the buyer can retry without paying twice.
    const resetStatus = error instanceof LlmError && error.code === 'not_configured' ? 'pending' : 'failed';
    try {
      await deps.store.updateReport(row.id, { status: resetStatus });
    } catch {
      /* the claim stays in 'generating'; the operator can see it in the DB */
    }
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

// ---------------------------------------------------------------------------------------------
// GET /api/reports/:token
// ---------------------------------------------------------------------------------------------

export async function handleGetReport(request: Request, env: Env, deps: ReportDeps, token: string): Promise<Response> {
  const limit = checkRateLimit(
    `token-lookup:${clientIp(request)}`,
    RATE_LIMITS.tokenLookupPerIp.limit,
    RATE_LIMITS.tokenLookupPerIp.windowMs,
    nowMs(deps),
  );
  if (!limit.allowed) return rateLimited(request, env, limit.retryAfterSeconds);

  const lookup = await lookupByToken(request, env, deps, token);
  if (!lookup.ok) return lookup.response;
  const row = lookup.row;

  let followups: FollowupRow[] = [];
  if (row.status === 'ready') {
    try {
      followups = await deps.store.listFollowups(row.id);
    } catch (error) {
      return storeError(request, env, error);
    }
  }

  return jsonResponse(request, env, 200, {
    status: row.status === 'generating' ? 'pending' : row.status,
    productId: row.product_id,
    lang: row.lang,
    chart: row.chart_snapshot as unknown as JsonValue,
    partnerChart: row.partner_chart_snapshot as unknown as JsonValue,
    report: row.report_json as unknown as JsonValue,
    followups: followups.filter((f) => f.status === 'answered').map(publicFollowup),
    ...reportCounts(row),
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  });
}

// ---------------------------------------------------------------------------------------------
// POST /api/reports/:token/followups
// ---------------------------------------------------------------------------------------------

export async function handleFollowup(
  request: Request,
  env: Env,
  deps: ReportDeps,
  token: string,
): Promise<Response> {
  const ip = clientIp(request);
  const now = nowMs(deps);
  const ipLimit = checkRateLimit(`followup-ip:${ip}`, RATE_LIMITS.followupPerIp.limit, RATE_LIMITS.followupPerIp.windowMs, now);
  if (!ipLimit.allowed) return rateLimited(request, env, ipLimit.retryAfterSeconds);

  if (!isValidTokenShape(token)) {
    return errorResponse(request, env, 404, 'not_found', 'No report matches this link.');
  }
  const tokenHash = await hashAccessToken(token);
  const tokenLimit = checkRateLimit(
    `followup-token:${tokenHash.slice(0, 16)}`,
    RATE_LIMITS.followupPerToken.limit,
    RATE_LIMITS.followupPerToken.windowMs,
    now,
  );
  if (!tokenLimit.allowed) return rateLimited(request, env, tokenLimit.retryAfterSeconds);

  const body = await readJsonBody(request, MAX_FOLLOWUP_BODY_BYTES);
  if (!body.ok) return errorResponse(request, env, body.status, body.code, body.message);
  if (!isRecord(body.value)) {
    return errorResponse(request, env, 400, 'invalid_request', 'Body must be a JSON object.');
  }
  const extraKey = onlyKeys(body.value, ['question']);
  if (extraKey) {
    return errorResponse(request, env, 422, 'invalid_request', `Unexpected field "${extraKey}".`);
  }
  if (typeof body.value.question !== 'string') {
    return errorResponse(request, env, 422, 'invalid_question', 'Question must be a string.');
  }
  const question = cleanText(body.value.question).replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n');
  if (!question) {
    return errorResponse(request, env, 422, 'invalid_question', 'Question is empty.');
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return errorResponse(request, env, 422, 'question_too_long', `Question must be ${MAX_QUESTION_LENGTH} characters or fewer.`);
  }

  const lookup = await lookupByToken(request, env, deps, token, { allowExpired: false });
  if (!lookup.ok) return lookup.response;
  const row = lookup.row;
  if (row.status !== 'ready' || !row.report_json || !row.chart_snapshot) {
    return errorResponse(request, env, 409, 'report_not_ready', 'The report is not ready for follow-up questions yet.');
  }

  // Atomic decrement — race-safe even with concurrent requests.
  let remaining: number | null;
  try {
    remaining = await deps.store.consumeFollowupSlot(row.id);
  } catch (error) {
    return storeError(request, env, error);
  }
  if (remaining === null) {
    return errorResponse(request, env, 409, 'followups_exhausted', 'No follow-up questions are left for this report.');
  }

  const run = llm(deps);
  try {
    const result = await run(env, {
      system: buildFollowupSystemPrompt(row.lang),
      user: buildFollowupUserMessage({
        lang: row.lang,
        question,
        chart: row.chart_snapshot,
        partnerChart: row.partner_chart_snapshot,
        report: row.report_json,
      }),
      maxOutputTokens: 1500,
    });
    const parsed = parseFollowupAnswer(result.text);
    await deps.store.insertFollowup(row.id, question, parsed.answer, parsed.evidenceTags, 'answered');
    return jsonResponse(request, env, 200, {
      question,
      answer: parsed.answer,
      evidenceTags: parsed.evidenceTags as unknown as JsonValue,
      followupRemaining: remaining,
      followupTotal: row.followup_total,
    });
  } catch (error) {
    // Give the slot back so a provider outage does not cost the buyer a question.
    try {
      await deps.store.restoreFollowupSlot(row.id);
    } catch {
      /* the slot remains consumed; the error response tells the client */
    }
    try {
      await deps.store.insertFollowup(row.id, question, null, [], 'failed');
    } catch {
      /* audit row is best-effort */
    }
    if (error instanceof ReportValidationError) {
      return errorResponse(request, env, 502, 'llm_invalid_output', 'The answer failed validation. Please try again.', {
        'x-followup-restored': '1',
      });
    }
    if (error instanceof LlmError) {
      const code = error.code === 'not_configured' ? 'llm_not_configured' : error.code === 'timeout' ? 'llm_timeout' : 'llm_failed';
      const status = error.code === 'not_configured' ? 503 : error.code === 'timeout' ? 504 : 502;
      return errorResponse(request, env, status, code, 'The AI provider could not answer right now. Your question count was not used.', {
        'x-followup-restored': '1',
      });
    }
    return storeError(request, env, error);
  }
}

// ---------------------------------------------------------------------------------------------
// DELETE /api/reports/:token
// ---------------------------------------------------------------------------------------------

export async function handleDeleteReport(request: Request, env: Env, deps: ReportDeps, token: string): Promise<Response> {
  const limit = checkRateLimit(
    `token-lookup:${clientIp(request)}`,
    RATE_LIMITS.tokenLookupPerIp.limit,
    RATE_LIMITS.tokenLookupPerIp.windowMs,
    nowMs(deps),
  );
  if (!limit.allowed) return rateLimited(request, env, limit.retryAfterSeconds);

  const lookup = await lookupByToken(request, env, deps, token, { allowExpired: true });
  if (!lookup.ok) return lookup.response;

  try {
    await deps.store.deleteReport(lookup.row.id);
  } catch (error) {
    return storeError(request, env, error);
  }
  return jsonResponse(request, env, 200, { deleted: true });
}

/** Exported for tests: the products a report can belong to. */
export function isKnownProduct(value: unknown): value is ProductId {
  return isProductId(value);
}
