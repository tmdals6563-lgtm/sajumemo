/**
 * POST /api/webhooks/lemonsqueezy — the ONLY place a paid report row comes into existence.
 *
 *  1. X-Signature = HMAC-SHA256(rawBody) with LEMONSQUEEZY_WEBHOOK_SECRET, constant-time compare.
 *  2. Idempotency: `webhook_events.idempotency_key` is unique; a replayed delivery is acknowledged
 *     without side effects (failed deliveries may be retried by the provider).
 *  3. order_created (status=paid): variant → product via env map, amount/currency re-checked
 *     against SERVER_PRICES, then a pending report row is created with a 256-bit random token
 *     (stored hashed) and the unique report link is emailed through Resend.
 *  4. order_refunded: the report data is deleted immediately.
 *  5. Failures return non-2xx so Lemon Squeezy retries; success is idempotent.
 */
import { SERVER_PRICES } from '../checkout';
import type { Env } from '../_shared/env';
import { siteUrl, ttlDays, variantProductMap } from '../_shared/env';
import { isValidEmail, sendReportLinkEmail, type ReportEmailInput } from '../_shared/email';
import {
  errorResponse,
  hmacSha256Hex,
  isRecord,
  jsonResponse,
  timingSafeEqualString,
} from '../_shared/http';
import { SupabaseError } from '../_shared/store';
import { generateAccessToken, hashAccessToken, sha256Hex } from '../_shared/token';
import { isLang, PRODUCT_FOLLOWUPS, type ProductId } from '../../src/report/schema';
import type { Lang } from '../../src/engine/types';
import type { ReportDeps } from '../reports';

export type SendReportEmail = (env: Env, input: ReportEmailInput) => Promise<{ id: string }>;

export interface WebhookDeps extends ReportDeps {
  sendEmail?: SendReportEmail;
}

const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

export const PRODUCT_NAMES: Record<Lang, Record<ProductId, string>> = {
  ko: { newyear2027: '2027 신년 운세', full: '종합 사주 리포트', couple: '둘이 궁합', bundle: '올인원 번들' },
  en: { newyear2027: '2027 New Year Reading', full: 'Full Saju Report', couple: 'Couple Compatibility', bundle: 'All-in-one Bundle' },
  ja: { newyear2027: '2027年 新年の運勢', full: '総合四柱推命レポート', couple: 'ふたりの相性', bundle: 'お得なセット' },
};

/** Lemon Squeezy signs the raw request body with HMAC-SHA256 and sends the hex digest. */
export async function verifyLemonSqueezySignature(
  rawBody: string,
  signatureHeader: string | undefined,
  secret: string,
): Promise<boolean> {
  if (!signatureHeader || !secret) return false;
  const provided = signatureHeader.trim().toLowerCase().replace(/^sha256=/, '');
  if (!/^[0-9a-f]{64}$/.test(provided)) return false;
  const expected = await hmacSha256Hex(secret, rawBody);
  return timingSafeEqualString(expected, provided);
}

/**
 * Amount check against the server price table (the client price is never trusted).
 * USD is in cents. KRW is accepted in whole won or in Lemon Squeezy's cents convention (×100).
 */
export function amountMatches(productId: ProductId, currency: string, total: unknown): boolean {
  if (typeof total !== 'number' || !Number.isFinite(total) || !Number.isInteger(total)) return false;
  const price = SERVER_PRICES[productId];
  if (currency === 'USD') return total === price.usdCents;
  if (currency === 'KRW') return total === price.krw || total === price.krw * 100;
  return false;
}

interface LemonSqueezyPayload {
  meta?: {
    event_name?: string;
    webhook_id?: string | number;
    custom_data?: { lang?: string } | null;
    test_mode?: boolean;
  };
  data?: {
    id?: string | number;
    type?: string;
    attributes?: {
      status?: string;
      total?: number;
      currency?: string;
      user_email?: string;
      refunded?: boolean;
      variant_id?: number | string;
      first_order_item?: { variant_id?: number | string; product_id?: number | string } | null;
    };
  };
}

type EventOutcome =
  | { kind: 'processed'; body: Record<string, unknown> }
  | { kind: 'ignored'; reason: string }
  | { kind: 'failed'; status: number; code: string; message: string };

export async function handleLemonSqueezyWebhook(request: Request, env: Env, deps: WebhookDeps): Promise<Response> {
  if (request.method !== 'POST') {
    return errorResponse(request, env, 405, 'method_not_allowed', 'Use POST.');
  }
  const secret = env.LEMONSQUEEZY_WEBHOOK_SECRET || '';
  if (!secret) {
    return errorResponse(request, env, 503, 'webhook_not_configured', 'LEMONSQUEEZY_WEBHOOK_SECRET is not configured.');
  }

  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return errorResponse(request, env, 400, 'invalid_body', 'Could not read the webhook body.');
  }
  if (rawBody.length > MAX_WEBHOOK_BODY_BYTES) {
    return errorResponse(request, env, 413, 'payload_too_large', 'Webhook body is too large.');
  }

  const signature = request.headers.get('x-signature') ?? undefined;
  if (!(await verifyLemonSqueezySignature(rawBody, signature, secret))) {
    return errorResponse(request, env, 401, 'invalid_signature', 'Webhook signature verification failed.');
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody) as unknown;
  } catch {
    return errorResponse(request, env, 400, 'invalid_json', 'Webhook body must be JSON.');
  }
  if (!isRecord(parsedBody)) {
    return errorResponse(request, env, 400, 'invalid_json', 'Webhook body must be an object.');
  }
  const payload = parsedBody as LemonSqueezyPayload;

  const eventName = typeof payload.meta?.event_name === 'string' ? payload.meta.event_name : 'unknown';
  const dataId = payload.data?.id !== undefined && payload.data?.id !== null ? String(payload.data.id) : null;
  const payloadSha = await sha256Hex(rawBody);
  const idempotencyKey = `ls:${eventName}:${dataId ?? payloadSha.slice(0, 32)}`;

  const now = (deps.now ?? Date.now)();
  let eventRowId = '';
  try {
    const begun = await deps.store.beginWebhookEvent('lemonsqueezy', idempotencyKey, eventName, payloadSha);
    if (!begun.inserted) {
      if (begun.row && begun.row.status === 'failed') {
        // The provider is re-delivering an event whose processing failed — try again.
        await deps.store.retryWebhookEvent(begun.row.id);
        eventRowId = begun.row.id;
      } else {
        return jsonResponse(request, env, 200, { ok: true, duplicate: true });
      }
    } else if (begun.row) {
      eventRowId = begun.row.id;
    }

    const outcome = await processEvent(payload, eventName, dataId, now, env, deps, idempotencyKey);
    if (outcome.kind === 'processed') {
      await deps.store.finishWebhookEvent(eventRowId, 'processed', null);
      return jsonResponse(request, env, 200, { ok: true, ...outcome.body });
    }
    if (outcome.kind === 'ignored') {
      await deps.store.finishWebhookEvent(eventRowId, 'ignored', outcome.reason);
      return jsonResponse(request, env, 200, { ok: true, ignored: outcome.reason });
    }
    await deps.store.finishWebhookEvent(eventRowId, 'failed', outcome.code);
    return errorResponse(request, env, outcome.status, outcome.code, outcome.message);
  } catch (error) {
    try {
      if (eventRowId) await deps.store.finishWebhookEvent(eventRowId, 'failed', 'processing_error');
    } catch {
      /* ignore */
    }
    if (error instanceof SupabaseError) {
      return errorResponse(request, env, 503, 'storage_unavailable', 'The report service is temporarily unavailable.');
    }
    return errorResponse(request, env, 500, 'internal_error', 'Webhook processing failed.');
  }
}

async function processEvent(
  payload: LemonSqueezyPayload,
  eventName: string,
  dataId: string | null,
  now: number,
  env: Env,
  deps: WebhookDeps,
  idempotencyKey: string,
): Promise<EventOutcome> {
  if (eventName === 'order_refunded') {
    if (!dataId) return { kind: 'ignored', reason: 'missing_order_id' };
    const existing = await deps.store.findReportByOrderId(dataId);
    if (existing) {
      await deps.store.deleteReport(existing.id);
      return { kind: 'processed', body: { refunded: true, deleted: true } };
    }
    return { kind: 'processed', body: { refunded: true, deleted: false } };
  }

  if (eventName !== 'order_created') {
    return { kind: 'ignored', reason: 'unhandled_event' };
  }

  const attrs = payload.data?.attributes;
  if (!attrs) return { kind: 'ignored', reason: 'missing_attributes' };
  if (attrs.status !== 'paid' || attrs.refunded === true) {
    return { kind: 'ignored', reason: 'not_paid' };
  }
  if (!dataId) return { kind: 'failed', status: 422, code: 'missing_order_id', message: 'Order id is missing.' };

  const variantId = String(attrs.first_order_item?.variant_id ?? attrs.variant_id ?? '');
  const productId = variantProductMap(env)[variantId];
  if (!productId) {
    return { kind: 'failed', status: 422, code: 'unknown_variant', message: 'This variant is not mapped to a SajuMemo product.' };
  }

  const currency = String(attrs.currency || '').toUpperCase();
  if (!amountMatches(productId, currency, attrs.total)) {
    return { kind: 'failed', status: 422, code: 'amount_mismatch', message: 'Order amount or currency does not match the server price.' };
  }

  const email = attrs.user_email;
  if (!isValidEmail(email)) {
    return { kind: 'failed', status: 422, code: 'invalid_buyer_email', message: 'The order has no usable buyer email for delivery.' };
  }

  const existing = await deps.store.findReportByOrderId(dataId);
  if (existing) {
    return { kind: 'processed', body: { duplicateOrder: true } };
  }

  const customLang = payload.meta?.custom_data?.lang;
  const lang: Lang = isLang(customLang) ? customLang : 'ko';
  const quota = PRODUCT_FOLLOWUPS[productId];
  const days = ttlDays(env);
  const token = generateAccessToken();
  const tokenHash = await hashAccessToken(token);
  const expiresAt = new Date(now + days * 24 * 60 * 60 * 1000).toISOString();

  const row = await deps.store.insertReport({
    access_token_hash: tokenHash,
    product_id: productId,
    lang,
    followup_remaining: quota,
    followup_total: quota,
    provider_order_id: dataId,
    provider_event_id: idempotencyKey,
    expires_at: expiresAt,
  });

  const url = `${siteUrl(env)}/#/report/${token}`;
  const send = deps.sendEmail ?? ((e: Env, input: ReportEmailInput) => sendReportLinkEmail(e, input));
  try {
    await send(env, { to: email, lang, productName: PRODUCT_NAMES[lang][productId], url, ttlDays: days });
  } catch {
    // No link delivered → remove the row so a provider retry issues a fresh token and resends.
    await deps.store.deleteReport(row.id);
    return { kind: 'failed', status: 502, code: 'email_failed', message: 'The report link email could not be sent; the provider will retry.' };
  }
  await deps.store.updateReport(row.id, { email_delivery_status: 'sent' });
  return { kind: 'processed', body: { created: true } };
}
