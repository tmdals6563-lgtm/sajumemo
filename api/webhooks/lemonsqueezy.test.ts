import { beforeEach, describe, expect, it } from 'vitest';
import type { Env } from '../_shared/env';
import type { ReportEmailInput } from '../_shared/email';
import { hmacSha256Hex } from '../_shared/http';
import { createMemoryStore, type MemoryStore } from '../_shared/memoryStore';
import { resetRateLimits } from '../_shared/rateLimit';
import { hashAccessToken } from '../_shared/token';
import { amountMatches, handleLemonSqueezyWebhook, verifyLemonSqueezySignature } from './lemonsqueezy';

const SECRET = 'test-webhook-signing-secret-not-real';
const NOW = Date.UTC(2026, 11, 27, 6, 0, 0);
const SITE = 'https://tmdals6563-lgtm.github.io/sajumemo';

const ENV: Env = {
  LEMONSQUEEZY_WEBHOOK_SECRET: SECRET,
  LEMONSQUEEZY_VARIANT_ID_NEWYEAR2027: '556',
  LEMONSQUEEZY_VARIANT_ID_FULL: '555',
  LEMONSQUEEZY_VARIANT_ID_COUPLE: '557',
  LEMONSQUEEZY_VARIANT_ID_BUNDLE: '558',
  ALLOWED_ORIGINS: 'https://tmdals6563-lgtm.github.io',
  SITE_URL: SITE,
  REPORT_TTL_DAYS: '30',
  RESEND_API_KEY: 'test-resend-key-not-real',
};

interface OrderOverrides {
  event?: string;
  id?: string;
  status?: string;
  total?: number;
  currency?: string;
  email?: string;
  variantId?: number;
  lang?: string;
  refunded?: boolean;
}

function orderPayload(o: OrderOverrides = {}): string {
  return JSON.stringify({
    meta: {
      event_name: o.event ?? 'order_created',
      webhook_id: 'wh-evt-1',
      custom_data: o.lang ? { lang: o.lang } : {},
    },
    data: {
      type: 'orders',
      id: o.id ?? '1001',
      attributes: {
        status: o.status ?? 'paid',
        total: o.total ?? 999,
        currency: o.currency ?? 'USD',
        user_email: o.email ?? 'buyer@example.com',
        refunded: o.refunded ?? false,
        first_order_item: { variant_id: o.variantId ?? 555, product_id: 77 },
      },
    },
  });
}

async function signedRequest(body: string, signatureOverride?: string): Promise<Request> {
  const sig = signatureOverride ?? (await hmacSha256Hex(SECRET, body));
  return new Request('https://api.sajumemo.test/api/webhooks/lemonsqueezy', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-signature': sig },
    body,
  });
}

let store: MemoryStore;
let sent: ReportEmailInput[];
let failEmail: boolean;
let deps: {
  store: MemoryStore;
  now: () => number;
  sendEmail: (env: Env, input: ReportEmailInput) => Promise<{ id: string }>;
};

beforeEach(() => {
  resetRateLimits();
  store = createMemoryStore(() => NOW);
  sent = [];
  failEmail = false;
  deps = {
    store,
    now: () => NOW,
    sendEmail: async (_env, input) => {
      if (failEmail) throw new Error('email down');
      sent.push(input);
      return { id: `email-${sent.length}` };
    },
  };
});

describe('verifyLemonSqueezySignature (HMAC-SHA256, constant-time)', () => {
  it('accepts a correctly signed body and rejects tampering, wrong secrets and malformed headers', async () => {
    const body = orderPayload();
    const sig = await hmacSha256Hex(SECRET, body);
    expect(await verifyLemonSqueezySignature(body, sig, SECRET)).toBe(true);
    expect(await verifyLemonSqueezySignature(body, `sha256=${sig}`, SECRET)).toBe(true);
    expect(await verifyLemonSqueezySignature(`${body} `, sig, SECRET)).toBe(false);
    expect(await verifyLemonSqueezySignature(body, await hmacSha256Hex('other-secret', body), SECRET)).toBe(false);
    expect(await verifyLemonSqueezySignature(body, undefined, SECRET)).toBe(false);
    expect(await verifyLemonSqueezySignature(body, 'garbage', SECRET)).toBe(false);
    expect(await verifyLemonSqueezySignature(body, sig, '')).toBe(false);
    expect(await verifyLemonSqueezySignature(body, sig.toUpperCase(), SECRET)).toBe(true);
  });
});

describe('amountMatches — server price table re-check', () => {
  it('checks USD cents and KRW (won or LS cents convention) against SERVER_PRICES', () => {
    expect(amountMatches('full', 'USD', 999)).toBe(true);
    expect(amountMatches('full', 'USD', 998)).toBe(false);
    expect(amountMatches('full', 'KRW', 9900)).toBe(true);
    expect(amountMatches('full', 'KRW', 990000)).toBe(true);
    expect(amountMatches('full', 'KRW', 9800)).toBe(false);
    expect(amountMatches('bundle', 'USD', 1299)).toBe(true);
    expect(amountMatches('full', 'EUR', 999)).toBe(false);
    expect(amountMatches('full', 'USD', '999')).toBe(false);
    expect(amountMatches('full', 'USD', 999.5)).toBe(false);
  });
});

describe('POST /api/webhooks/lemonsqueezy', () => {
  it('rejects invalid signatures and missing secrets without touching the store', async () => {
    const body = orderPayload();
    const bad = await handleLemonSqueezyWebhook(await signedRequest(body, 'a'.repeat(64)), ENV, deps);
    expect(bad.status).toBe(401);
    expect(store.reports.size).toBe(0);
    expect(store.webhookEvents.size).toBe(0);
    expect(sent.length).toBe(0);

    const noSecret = await handleLemonSqueezyWebhook(await signedRequest(body), {}, deps);
    expect(noSecret.status).toBe(503);
    expect(store.reports.size).toBe(0);

    const wrongMethod = await handleLemonSqueezyWebhook(
      new Request('https://api.sajumemo.test/api/webhooks/lemonsqueezy', { method: 'GET' }),
      ENV,
      deps,
    );
    expect(wrongMethod.status).toBe(405);
  });

  it('creates a pending report, emails the unique link, and stores only the token hash', async () => {
    const res = await handleLemonSqueezyWebhook(await signedRequest(orderPayload()), ENV, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, created: true });

    expect(store.reports.size).toBe(1);
    const row = [...store.reports.values()][0];
    expect(row).toMatchObject({
      product_id: 'full',
      lang: 'ko',
      status: 'pending',
      followup_remaining: 3,
      followup_total: 3,
      provider_order_id: '1001',
      email_delivery_status: 'sent',
    });
    expect(row.access_token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.expires_at).toBe(new Date(NOW + 30 * 86400000).toISOString());
    expect(row.chart_snapshot).toBeNull();
    expect(row.report_json).toBeNull();

    expect(sent.length).toBe(1);
    expect(sent[0].to).toBe('buyer@example.com');
    expect(sent[0].lang).toBe('ko');
    expect(sent[0].productName).toBe('종합 사주 리포트');
    const match = /#\/report\/([A-Za-z0-9_-]{32,64})$/.exec(sent[0].url);
    expect(match).not.toBeNull();
    const token = match![1];
    expect(sent[0].url.startsWith(`${SITE}/#/report/`)).toBe(true);
    expect(await hashAccessToken(token)).toBe(row.access_token_hash);
    // The raw token is never persisted anywhere in the store.
    expect(JSON.stringify([...store.reports.values()])).not.toContain(token);
    expect(JSON.stringify(store.webhookEvents.size ? [...store.webhookEvents.values()] : [])).not.toContain(token);
  });

  it('honours the order language, product mapping and per-product question quota', async () => {
    const bundle = orderPayload({ id: '2001', variantId: 558, total: 1299, lang: 'ja' });
    const res = await handleLemonSqueezyWebhook(await signedRequest(bundle), ENV, deps);
    expect(res.status).toBe(200);
    const row = [...store.reports.values()][0];
    expect(row.product_id).toBe('bundle');
    expect(row.lang).toBe('ja');
    expect(row.followup_remaining).toBe(4);
    expect(row.followup_total).toBe(4);
    expect(sent[0].lang).toBe('ja');
    expect(sent[0].productName).toBe('お得なセット');
  });

  it('is idempotent: a replayed delivery creates nothing and sends no second email', async () => {
    const body = orderPayload();
    const first = await handleLemonSqueezyWebhook(await signedRequest(body), ENV, deps);
    expect(first.status).toBe(200);
    const second = await handleLemonSqueezyWebhook(await signedRequest(body), ENV, deps);
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({ ok: true, duplicate: true });
    expect(store.reports.size).toBe(1);
    expect(sent.length).toBe(1);
    expect([...store.webhookEvents.values()][0].status).toBe('processed');
  });

  it('ignores unpaid, refunded and unhandled events', async () => {
    const pending = await handleLemonSqueezyWebhook(await signedRequest(orderPayload({ status: 'pending' })), ENV, deps);
    expect(pending.status).toBe(200);
    expect(await pending.json()).toMatchObject({ ok: true, ignored: 'not_paid' });
    expect(store.reports.size).toBe(0);

    const other = await handleLemonSqueezyWebhook(await signedRequest(orderPayload({ event: 'subscription_created' })), ENV, deps);
    expect(other.status).toBe(200);
    expect(await other.json()).toMatchObject({ ignored: 'unhandled_event' });
    expect(store.reports.size).toBe(0);
  });

  it('rejects amount mismatches, unknown variants and missing buyer emails (fail closed)', async () => {
    const mismatch = await handleLemonSqueezyWebhook(
      await signedRequest(orderPayload({ id: '3001', total: 100 })),
      ENV,
      deps,
    );
    expect(mismatch.status).toBe(422);
    expect(await mismatch.json()).toMatchObject({ error: 'amount_mismatch' });
    expect(store.reports.size).toBe(0);

    const unknownVariant = await handleLemonSqueezyWebhook(
      await signedRequest(orderPayload({ id: '3002', variantId: 9999 })),
      ENV,
      deps,
    );
    expect(unknownVariant.status).toBe(422);
    expect(await unknownVariant.json()).toMatchObject({ error: 'unknown_variant' });

    const badEmail = await handleLemonSqueezyWebhook(
      await signedRequest(orderPayload({ id: '3003', email: 'not-an-email' })),
      ENV,
      deps,
    );
    expect(badEmail.status).toBe(422);
    expect(await badEmail.json()).toMatchObject({ error: 'invalid_buyer_email' });
    expect(store.reports.size).toBe(0);

    const failedEvents = [...store.webhookEvents.values()].filter((e) => e.status === 'failed');
    expect(failedEvents.length).toBe(3);
  });

  it('rolls back the report when the email fails and succeeds on the provider retry', async () => {
    const body = orderPayload({ id: '4001' });
    failEmail = true;
    const first = await handleLemonSqueezyWebhook(await signedRequest(body), ENV, deps);
    expect(first.status).toBe(502);
    expect(await first.json()).toMatchObject({ error: 'email_failed' });
    expect(store.reports.size).toBe(0);
    expect([...store.webhookEvents.values()][0].status).toBe('failed');

    failEmail = false;
    const retry = await handleLemonSqueezyWebhook(await signedRequest(body), ENV, deps);
    expect(retry.status).toBe(200);
    expect(await retry.json()).toMatchObject({ ok: true, created: true });
    expect(store.reports.size).toBe(1);
    expect(sent.length).toBe(1);
    expect([...store.webhookEvents.values()][0].status).toBe('processed');
  });

  it('deletes the report data when a refund webhook arrives', async () => {
    await handleLemonSqueezyWebhook(await signedRequest(orderPayload({ id: '5001' })), ENV, deps);
    expect(store.reports.size).toBe(1);

    const refund = await handleLemonSqueezyWebhook(
      await signedRequest(orderPayload({ id: '5001', event: 'order_refunded', status: 'refunded' })),
      ENV,
      deps,
    );
    expect(refund.status).toBe(200);
    expect(await refund.json()).toMatchObject({ ok: true, refunded: true, deleted: true });
    expect(store.reports.size).toBe(0);
    expect(store.followups.size).toBe(0);
  });
});
