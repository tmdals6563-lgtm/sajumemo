import { beforeEach, describe, expect, it } from 'vitest';
import { calculateChart } from '../src/engine/chart';
import { buildSanitizedChartPayload } from '../src/engine/payload';
import type { BirthInput } from '../src/engine/types';
import type { Env } from './_shared/env';
import { LlmError, type LlmRequest, type LlmResult } from './_shared/llm';
import { createMemoryStore, type MemoryStore } from './_shared/memoryStore';
import { resetRateLimits } from './_shared/rateLimit';
import { makeReportJson } from './_shared/testFixtures';
import { generateAccessToken, hashAccessToken } from './_shared/token';
import { handleRequest, type WorkerDeps } from './worker';

const NOW = Date.UTC(2026, 11, 27, 6, 0, 0); // 2026-12-27 15:00 KST
const ALLOWED = 'https://tmdals6563-lgtm.github.io';
const ENV: Env = { LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'test-gemini-key-not-real' };

const PRIVATE_INPUT: BirthInput = {
  nickname: '승민',
  calendar: 'solar',
  isLeapMonth: false,
  year: 1998,
  month: 1,
  day: 23,
  cityId: 'seoul',
  timeKnown: true,
  hour: 10,
  minute: 30,
  gender: 'female',
};
const PAYLOAD = buildSanitizedChartPayload(calculateChart(PRIVATE_INPUT));
const OTHER_PAYLOAD = buildSanitizedChartPayload(
  calculateChart({ ...PRIVATE_INPUT, nickname: '', year: 1996, month: 5, day: 12, hour: 14, minute: 0 }),
);
const PARTNER_PAYLOAD = buildSanitizedChartPayload(
  calculateChart({ ...PRIVATE_INPUT, nickname: '', year: 1994, month: 8, day: 3, hour: 9, minute: 0 }),
);

let store: MemoryStore;
let llmCalls: LlmRequest[];
let llmResponder: (req: LlmRequest) => Promise<LlmResult>;
let deps: WorkerDeps;
let sentEmails: Array<{ to: string; subject: string; text: string }>;

function api(
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string | null> = {},
): Request {
  const base: Record<string, string> = {
    'content-type': 'application/json',
    origin: ALLOWED,
    'cf-connecting-ip': '203.0.113.10',
  };
  for (const [k, v] of Object.entries(headers)) {
    if (v === null) delete base[k];
    else base[k] = v;
  }
  return new Request(`https://api.sajumemo.test${path}`, {
    method,
    headers: base,
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  resetRateLimits();
  store = createMemoryStore(() => NOW);
  llmCalls = [];
  sentEmails = [];
  llmResponder = async (req) => {
    const parsed = JSON.parse(req.user) as { productId?: string; outputLanguage?: string };
    return {
      text: JSON.stringify(makeReportJson((parsed.productId ?? 'full') as 'full', (parsed.outputLanguage ?? 'ko') as 'ko')),
      provider: 'gemini',
      model: 'gemini-3.8-flash',
    };
  };
  deps = {
    store,
    now: () => NOW,
    callLlm: async (_env, req) => {
      llmCalls.push(req);
      return llmResponder(req);
    },
  };
});

describe('POST /api/reports/free — free public report generation', () => {
  it('returns a fresh token, link and JSON report immediately (no Resend needed) and stores no PII', async () => {
    const res = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD, lang: 'ko' }), ENV, deps);
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      status: string;
      productId: string;
      lang: string;
      token: string;
      url: string;
      report: { sections: unknown[] };
      cached: boolean;
      emailStatus: string;
      followupRemaining: number;
      followupTotal: number;
      expiresAt: string;
      rateLimit: { limit: number; remaining: number; resetAt: string };
    };
    expect(body.status).toBe('ready');
    expect(body.productId).toBe('full');
    expect(body.lang).toBe('ko');
    expect(body.cached).toBe(false);
    expect(body.emailStatus).toBe('skipped');
    expect(body.followupRemaining).toBe(0);
    expect(body.followupTotal).toBe(1);
    expect(body.token).toMatch(/^[A-Za-z0-9_-]{32,64}$/);
    expect(body.url).toBe(`${'https://tmdals6563-lgtm.github.io/sajumemo'}/#/report/${body.token}`);
    expect(body.report.sections.length).toBe(5);
    expect(body.rateLimit).toMatchObject({ limit: 5, remaining: 4, resetAt: '2026-12-27T15:00:00.000Z' });
    expect(body.expiresAt).toBe(new Date(NOW + 30 * 24 * 3600 * 1000).toISOString());

    // Only the sanitized chart reached the model; maxOutputTokens leaves room for report JSON.
    expect(llmCalls.length).toBe(1);
    expect(llmCalls[0].maxOutputTokens).toBe(6000);
    for (const secret of ['승민', '1998', '01-23', '10:30', '서울', 'Seoul']) {
      expect(llmCalls[0].user).not.toContain(secret);
      expect(llmCalls[0].system).not.toContain(secret);
    }
    expect(JSON.parse(llmCalls[0].user).chart).toEqual(PAYLOAD);

    expect(store.reports.size).toBe(1);
    const row = [...store.reports.values()][0];
    expect(row.status).toBe('ready');
    expect(row.access_token_hash).toBe(await hashAccessToken(body.token));
    expect(row.provider_order_id).toMatch(/^freecache:v1:[0-9a-f]{64}$/);
    expect(row.provider_event_id).toMatch(/^free-ip:2026-12-27:[0-9a-f]{32}$/);
    expect(row.chart_snapshot).toEqual(PAYLOAD);
    expect(row.followup_remaining).toBe(0);
    expect(row.followup_total).toBe(1);
    // Raw token, raw IP and PII are never stored.
    const serialized = JSON.stringify(row);
    expect(serialized).not.toContain(body.token);
    expect(serialized).not.toContain('203.0.113.10');
    expect(serialized).not.toContain('승민');

    // The issued link can be reopened through the existing report endpoint (GET) and deleted.
    const get = await handleRequest(api('GET', `/api/reports/${body.token}`), ENV, deps);
    expect(get.status).toBe(200);
    expect(await get.json()).toMatchObject({ status: 'ready', productId: 'full', lang: 'ko', followupRemaining: 0 });
    const del = await handleRequest(api('DELETE', `/api/reports/${body.token}`), ENV, deps);
    expect(del.status).toBe(200);
    expect((await handleRequest(api('GET', `/api/reports/${body.token}`), ENV, deps)).status).toBe(404);
  });

  it('serves the same (product, lang, chart) from cache to a different visitor without calling the LLM again', async () => {
    const first = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD, lang: 'ko' }), ENV, deps);
    expect(first.status).toBe(201);
    const firstBody = (await first.json()) as { token: string; report: unknown };
    expect(llmCalls.length).toBe(1);

    const second = await handleRequest(
      api('POST', '/api/reports/free', { chart: PAYLOAD, lang: 'ko' }, { 'cf-connecting-ip': '198.51.100.77' }),
      ENV,
      deps,
    );
    expect(second.status).toBe(200);
    const secondBody = (await second.json()) as { token: string; report: unknown; cached: boolean; url: string };
    expect(secondBody.cached).toBe(true);
    expect(secondBody.report).toEqual(firstBody.report);
    expect(secondBody.token).not.toBe(firstBody.token);
    expect(secondBody.url).toContain(secondBody.token);
    expect(llmCalls.length).toBe(1); // no second LLM call

    // Each visitor owns a separate row/token; the first report is untouched.
    expect(store.reports.size).toBe(2);
    const copy = [...store.reports.values()].find((r) => r.provider_order_id === null);
    expect(copy?.access_token_hash).toBe(await hashAccessToken(secondBody.token));
    expect(copy?.report_json).toEqual(firstBody.report);
    expect((await handleRequest(api('GET', `/api/reports/${firstBody.token}`), ENV, deps)).status).toBe(200);

    // A different language is a different cache key → a real LLM call.
    const ja = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD, lang: 'ja' }), ENV, deps);
    expect(ja.status).toBe(201);
    expect(((await ja.json()) as { cached: boolean }).cached).toBe(false);
    expect(llmCalls.length).toBe(2);

    // A different chart is a different cache key too.
    const other = await handleRequest(api('POST', '/api/reports/free', { chart: OTHER_PAYLOAD, lang: 'ko' }), ENV, deps);
    expect(other.status).toBe(201);
    expect(llmCalls.length).toBe(3);
  });

  it('includes the partner chart in the cache key and validates couple rules', async () => {
    const missing = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD, productId: 'couple', lang: 'ko' }), ENV, deps);
    expect(missing.status).toBe(422);
    expect(await missing.json()).toMatchObject({ error: 'payload_rejected' });

    const wrong = await handleRequest(
      api('POST', '/api/reports/free', { chart: PAYLOAD, partnerChart: OTHER_PAYLOAD, productId: 'full', lang: 'ko' }),
      ENV,
      deps,
    );
    expect(wrong.status).toBe(422);

    const one = await handleRequest(
      api('POST', '/api/reports/free', { chart: PAYLOAD, partnerChart: PARTNER_PAYLOAD, productId: 'couple', lang: 'ko' }),
      ENV,
      deps,
    );
    expect(one.status).toBe(201);
    expect(llmCalls.length).toBe(1);

    const two = await handleRequest(
      api(
        'POST',
        '/api/reports/free',
        { chart: PAYLOAD, partnerChart: OTHER_PAYLOAD, productId: 'couple', lang: 'ko' },
        { 'cf-connecting-ip': '198.51.100.88' },
      ),
      ENV,
      deps,
    );
    expect(two.status).toBe(201);
    expect(((await two.json()) as { cached: boolean }).cached).toBe(false);
    expect(llmCalls.length).toBe(2);
  });

  it('reuses a cached report when only key order in the JSON body differs', async () => {
    const reverseKeys = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(reverseKeys);
      if (value !== null && typeof value === 'object') {
        const out: Record<string, unknown> = {};
        for (const key of Object.keys(value as Record<string, unknown>).reverse()) {
          out[key] = reverseKeys((value as Record<string, unknown>)[key]);
        }
        return out;
      }
      return value;
    };
    const first = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD, lang: 'ko' }), ENV, deps);
    expect(first.status).toBe(201);
    const reordered = JSON.stringify({ lang: 'ko', chart: reverseKeys(PAYLOAD) });
    expect(reordered).not.toBe(JSON.stringify({ lang: 'ko', chart: PAYLOAD }));
    const second = await handleRequest(api('POST', '/api/reports/free', reordered), ENV, deps);
    expect(second.status).toBe(200);
    expect(((await second.json()) as { cached: boolean }).cached).toBe(true);
    expect(llmCalls.length).toBe(1);
  });
});

describe('POST /api/reports/free — origin, validation and privacy gates', () => {
  it('requires an allowed Origin header and never calls the LLM otherwise', async () => {
    const noOrigin = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }, { origin: null }), ENV, deps);
    expect(noOrigin.status).toBe(403);
    expect(await noOrigin.json()).toMatchObject({ error: 'origin_not_allowed' });

    const evil = await handleRequest(
      api('POST', '/api/reports/free', { chart: PAYLOAD }, { origin: 'https://evil.example' }),
      ENV,
      deps,
    );
    expect(evil.status).toBe(403);
    expect(llmCalls.length).toBe(0);
    expect(store.reports.size).toBe(0);

    const preflight = await handleRequest(api('OPTIONS', '/api/reports/free', undefined, { origin: ALLOWED }), ENV, deps);
    expect(preflight.status).toBe(204);
    const evilPreflight = await handleRequest(
      api('OPTIONS', '/api/reports/free', undefined, { origin: 'https://evil.example' }),
      ENV,
      deps,
    );
    expect(evilPreflight.status).toBe(403);
  });

  it('rejects extra fields, personal chart data, bad product/lang/email and oversized bodies', async () => {
    const cases: Array<{ body: unknown; status: number; error: string }> = [
      { body: { chart: PAYLOAD, name: '승민' }, status: 422, error: 'payload_rejected' },
      { body: { chart: { ...PAYLOAD, nickname: '승민' } }, status: 422, error: 'payload_rejected' },
      { body: { chart: PAYLOAD, lang: 'fr' }, status: 422, error: 'invalid_lang' },
      { body: { chart: PAYLOAD, productId: 'free' }, status: 422, error: 'invalid_product' },
      { body: { chart: PAYLOAD, email: 'not-an-email' }, status: 422, error: 'invalid_email' },
      { body: { chart: PAYLOAD, email: 'a@b.co', extra: true }, status: 422, error: 'payload_rejected' },
      { body: { chart: PAYLOAD, email: `${'a'.repeat(250)}@b.co` }, status: 422, error: 'invalid_email' },
      { body: 'not json', status: 400, error: 'invalid_json' },
      { body: { chart: PAYLOAD, pad: 'x'.repeat(100 * 1024) }, status: 413, error: 'payload_too_large' },
    ];
    for (const c of cases) {
      const res = await handleRequest(api('POST', '/api/reports/free', c.body), ENV, deps);
      expect(res.status, JSON.stringify(c.body).slice(0, 80)).toBe(c.status);
      expect(await res.json()).toMatchObject({ error: c.error });
    }
    expect(llmCalls.length).toBe(0);
    expect(store.reports.size).toBe(0);
  });

  it('fails closed with 503 llm_not_configured before storing anything', async () => {
    const res = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), {}, deps);
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'llm_not_configured' });
    expect(store.reports.size).toBe(0);
  });

  it('answers 405 for wrong methods on /api/reports/free', async () => {
    const get = await handleRequest(api('GET', '/api/reports/free'), ENV, deps);
    expect(get.status).toBe(405);
    expect(get.headers.get('allow')).toBe('POST');
  });
});

describe('POST /api/reports/free — per-IP daily quota', () => {
  it('allows 5 per KST day per IP, then 429 rate_limited with ko/en/ja guidance and retry-after', async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD, lang: 'ko' }), ENV, deps);
      expect([200, 201]).toContain(res.status);
    }
    expect(llmCalls.length).toBe(1); // visits 2-5 were cache hits but still counted

    const limited = await handleRequest(api('POST', '/api/reports/free', { chart: OTHER_PAYLOAD, lang: 'ko' }), ENV, deps);
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('32400'); // 15:00 KST → 9 hours to midnight
    const ko = (await limited.json()) as { error: string; message: string; limit: number; retryAfterSeconds: number };
    expect(ko.error).toBe('rate_limited');
    expect(ko.message).toContain('내일 다시');
    expect(ko.limit).toBe(5);
    expect(ko.retryAfterSeconds).toBe(32400);
    expect(llmCalls.length).toBe(1);

    const en = await handleRequest(api('POST', '/api/reports/free', { chart: OTHER_PAYLOAD, lang: 'en' }), ENV, deps);
    expect(en.status).toBe(429);
    expect(((await en.json()) as { message: string }).message).toContain('tomorrow');
    const ja = await handleRequest(api('POST', '/api/reports/free', { chart: OTHER_PAYLOAD, lang: 'ja' }), ENV, deps);
    expect(ja.status).toBe(429);
    expect(((await ja.json()) as { message: string }).message).toContain('明日');

    // Another IP still has its own quota.
    const otherIp = await handleRequest(
      api('POST', '/api/reports/free', { chart: OTHER_PAYLOAD, lang: 'ko' }, { 'cf-connecting-ip': '198.51.100.200' }),
      ENV,
      deps,
    );
    expect(otherIp.status).toBe(201);
  });

  it('enforces the quota in the database even after the in-memory limiter is wiped (new isolate)', async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), ENV, deps);
      expect([200, 201]).toContain(res.status);
    }
    resetRateLimits(); // simulate another Cloudflare isolate with an empty in-memory map
    const limited = await handleRequest(api('POST', '/api/reports/free', { chart: OTHER_PAYLOAD }), ENV, deps);
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
    expect(llmCalls.length).toBe(1);
  });

  it('gives the quota back when generation fails', async () => {
    llmResponder = async () => {
      throw new LlmError('upstream', 'boom');
    };
    const failed = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), ENV, deps);
    expect(failed.status).toBe(502);
    expect(await failed.json()).toMatchObject({ error: 'llm_failed' });
    expect(store.reports.size).toBe(0); // failed row removed → cache slot and quota freed

    llmResponder = async (req) => {
      const parsed = JSON.parse(req.user) as { productId: string; outputLanguage: string };
      return {
        text: JSON.stringify(makeReportJson(parsed.productId as 'full', parsed.outputLanguage as 'ko')),
        provider: 'gemini',
        model: 'gemini-3.8-flash',
      };
    };
    const ok = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), ENV, deps);
    expect(ok.status).toBe(201);
    expect(((await ok.json()) as { rateLimit: { remaining: number } }).rateLimit.remaining).toBe(4);
  });
});

describe('POST /api/reports/free — optional email, cache state and health', () => {
  it('skips email when RESEND_API_KEY is missing and never stores the address', async () => {
    const res = await handleRequest(
      api('POST', '/api/reports/free', { chart: PAYLOAD, email: 'reader@example.com' }),
      ENV,
      deps,
    );
    expect(res.status).toBe(201);
    expect(((await res.json()) as { emailStatus: string }).emailStatus).toBe('skipped');
    expect(JSON.stringify([...store.reports.values()])).not.toContain('reader@example.com');
    expect(sentEmails.length).toBe(0);
  });

  it('sends the link through Resend when configured and still returns the report if email fails', async () => {
    const withResend: Env = { ...ENV, RESEND_API_KEY: 'test-resend-key-not-real' };
    const emailDeps: WorkerDeps = {
      ...deps,
      sendFreeEmail: async (_env, input) => {
        sentEmails.push({ to: input.to, subject: `${input.productName}`, text: input.url });
        return { id: 'email-1' };
      },
    };
    const res = await handleRequest(
      api('POST', '/api/reports/free', { chart: PAYLOAD, lang: 'en', email: 'reader@example.com' }),
      withResend,
      emailDeps,
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { emailStatus: string; url: string };
    expect(body.emailStatus).toBe('sent');
    expect(sentEmails.length).toBe(1);
    expect(sentEmails[0].to).toBe('reader@example.com');
    expect(sentEmails[0].text).toBe(body.url);
    expect(JSON.stringify([...store.reports.values()])).not.toContain('reader@example.com');

    const failing: WorkerDeps = {
      ...deps,
      sendFreeEmail: async () => {
        throw new Error('mail down');
      },
    };
    const res2 = await handleRequest(
      api('POST', '/api/reports/free', { chart: OTHER_PAYLOAD, lang: 'ko', email: 'reader2@example.com' }),
      withResend,
      failing,
    );
    expect(res2.status).toBe(201);
    expect(((await res2.json()) as { emailStatus: string }).emailStatus).toBe('failed');
  });

  it('regenerates when the cached row failed or expired and reports in-progress collisions as 409', async () => {
    const first = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), ENV, deps);
    expect(first.status).toBe(201);
    const cacheRow = [...store.reports.values()][0];

    cacheRow.status = 'failed';
    const second = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), ENV, deps);
    expect(second.status).toBe(201);
    expect(((await second.json()) as { cached: boolean }).cached).toBe(false);
    expect(llmCalls.length).toBe(2);

    const liveCache = [...store.reports.values()].find((r) => r.provider_order_id !== null)!;
    liveCache.status = 'generating';
    const inProgress = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), ENV, deps);
    expect(inProgress.status).toBe(409);
    expect(await inProgress.json()).toMatchObject({ error: 'generation_in_progress' });

    liveCache.status = 'ready';
    liveCache.expires_at = new Date(NOW - 1000).toISOString();
    const third = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), ENV, deps);
    expect(third.status).toBe(201);
    expect(llmCalls.length).toBe(3);
  });

  it('reports LLM configuration in /api/health without leaking the key', async () => {
    const health = await handleRequest(api('GET', '/api/health'), ENV, deps);
    expect(health.status).toBe(200);
    const body = (await health.json()) as Record<string, unknown>;
    expect(body).toMatchObject({
      ok: true,
      service: 'sajumemo-api',
      freeReports: true,
      llmProvider: 'gemini',
      llmConfigured: true,
      llmModel: 'gemini-3.8-flash',
      emailConfigured: false,
      freeDailyLimit: 5,
    });
    expect(JSON.stringify(body)).not.toContain('test-gemini-key-not-real');

    const unconfigured = await handleRequest(api('GET', '/api/health'), {}, deps);
    expect(await unconfigured.json()).toMatchObject({
      llmProvider: null,
      llmConfigured: false,
      llmModel: null,
      freeDailyLimit: 5,
    });
  });
});

describe('POST /api/reports/free — token sanity', () => {
  it('stores only hashes and never exposes provider columns in GET responses', async () => {
    const res = await handleRequest(api('POST', '/api/reports/free', { chart: PAYLOAD }), ENV, deps);
    const body = (await res.json()) as { token: string };
    const get = await handleRequest(api('GET', `/api/reports/${body.token}`), ENV, deps);
    const text = await get.text();
    expect(text).not.toContain('provider_order_id');
    expect(text).not.toContain('provider_event_id');
    expect(text).not.toContain('access_token_hash');
    expect(text).not.toContain('freecache:');
    expect(text).not.toContain('free-ip:');
    expect(text).not.toContain(body.token);
    expect(await handleRequest(api('GET', `/api/reports/${generateAccessToken()}`), ENV, deps)).toHaveProperty('status', 404);
  });
});
