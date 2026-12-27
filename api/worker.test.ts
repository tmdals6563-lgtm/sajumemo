import { beforeEach, describe, expect, it } from 'vitest';
import { calculateChart } from '../src/engine/chart';
import { buildSanitizedChartPayload } from '../src/engine/payload';
import type { BirthInput } from '../src/engine/types';
import type { Env } from './_shared/env';
import { LlmError, type LlmRequest, type LlmResult } from './_shared/llm';
import { createMemoryStore, type MemoryStore } from './_shared/memoryStore';
import type { ReportRow } from './_shared/store';
import { resetRateLimits } from './_shared/rateLimit';
import { makeReportJson } from './_shared/testFixtures';
import { generateAccessToken, hashAccessToken } from './_shared/token';
import { handleRequest, type WorkerDeps } from './worker';

const NOW = Date.UTC(2026, 11, 27, 6, 0, 0);
const ENV: Env = { LLM_PROVIDER: 'openai', OPENAI_API_KEY: 'test-llm-key-not-real' };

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
const PARTNER_PAYLOAD = buildSanitizedChartPayload(
  calculateChart({ ...PRIVATE_INPUT, nickname: '', year: 1996, month: 5, day: 12, hour: 14, minute: 0 }),
);

let store: MemoryStore;
let llmCalls: LlmRequest[];
let llmResponder: (req: LlmRequest) => Promise<LlmResult>;
let deps: WorkerDeps;

function api(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`https://api.sajumemo.test${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: 'https://tmdals6563-lgtm.github.io', ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
}

interface SeedOverrides {
  product_id?: ReportRow['product_id'];
  lang?: ReportRow['lang'];
  followup_remaining?: number;
  followup_total?: number;
  expires_at?: string;
  deleted_at?: string | null;
}

async function seedReport(overrides: SeedOverrides = {}) {
  const token = generateAccessToken();
  const row = store.seedReport({
    access_token_hash: await hashAccessToken(token),
    product_id: overrides.product_id ?? 'full',
    lang: overrides.lang ?? 'ko',
    followup_remaining: overrides.followup_remaining ?? 3,
    followup_total: overrides.followup_total ?? 3,
    provider_order_id: 'order-1',
    expires_at: overrides.expires_at ?? new Date(NOW + 7 * 24 * 3600 * 1000).toISOString(),
    deleted_at: overrides.deleted_at ?? null,
  });
  return { token, row };
}

beforeEach(() => {
  resetRateLimits();
  store = createMemoryStore(() => NOW);
  llmCalls = [];
  llmResponder = async (req) => {
    const parsed = JSON.parse(req.user) as { productId?: string; outputLanguage?: string; task?: string };
    if (parsed.task === 'answer_followup') {
      return {
        text: JSON.stringify({ answer: '첫 문단 답변.\n\n둘째 문단 답변.', evidenceTags: ['day_master', 'luck'] }),
        provider: 'openai',
        model: 'test-model',
      };
    }
    return {
      text: JSON.stringify(makeReportJson((parsed.productId ?? 'full') as 'full', (parsed.outputLanguage ?? 'ko') as 'ko')),
      provider: 'openai',
      model: 'test-model',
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

describe('Worker router basics', () => {
  it('serves health, 404 for unknown paths, 405 for wrong methods and CORS for the allowed origin', async () => {
    const health = await handleRequest(api('GET', '/api/health'), ENV, deps);
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ ok: true, service: 'sajumemo-api' });

    const missing = await handleRequest(api('GET', '/api/nope'), ENV, deps);
    expect(missing.status).toBe(404);

    const wrongMethod = await handleRequest(api('GET', '/api/reports'), ENV, deps);
    expect(wrongMethod.status).toBe(405);
    expect(wrongMethod.headers.get('allow')).toBe('POST');

    const preflight = await handleRequest(api('OPTIONS', '/api/reports'), ENV, deps);
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-origin')).toBe('https://tmdals6563-lgtm.github.io');

    const evilPreflight = await handleRequest(api('OPTIONS', '/api/reports', undefined, { origin: 'https://evil.example' }), ENV, deps);
    expect(evilPreflight.status).toBe(403);

    const getRes = await handleRequest(api('GET', '/api/health'), ENV, deps);
    expect(getRes.headers.get('cache-control')).toBe('no-store');
    expect(getRes.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('fails closed with 503 when the database is not configured', async () => {
    const res = await handleRequest(api('GET', '/api/reports/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'), {}, {});
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'storage_not_configured' });
    // health does not need the DB
    const health = await handleRequest(api('GET', '/api/health'), {}, {});
    expect(health.status).toBe(200);
  });
});

describe('POST /api/reports — generation from sanitized chart only', () => {
  it('rejects personal fields in the chart without calling the LLM', async () => {
    const { token } = await seedReport();
    const withNickname = { ...PAYLOAD, nickname: '승민' };
    const res = await handleRequest(api('POST', '/api/reports', { token, chart: withNickname }), ENV, deps);
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: 'payload_rejected' });
    expect(llmCalls.length).toBe(0);

    const withTopLevelEmail = { token, chart: PAYLOAD, email: 'me@example.com' };
    const res2 = await handleRequest(api('POST', '/api/reports', withTopLevelEmail), ENV, deps);
    expect(res2.status).toBe(422);
    expect(await res2.json()).toMatchObject({ error: 'payload_rejected' });
    expect(llmCalls.length).toBe(0);
  });

  it('creates the report, stores the sanitized chart and sends no PII to the LLM prompt', async () => {
    const { token, row } = await seedReport();
    const res = await handleRequest(api('POST', '/api/reports', { token, chart: PAYLOAD }), ENV, deps);
    expect(res.status).toBe(201);
    const body = (await res.json()) as { status: string; report: { sections: unknown[] }; followupRemaining: number };
    expect(body.status).toBe('ready');
    expect(body.report.sections.length).toBe(5);
    expect(body.followupRemaining).toBe(3);

    expect(llmCalls.length).toBe(1);
    expect(llmCalls[0].system).toContain('temperament');
    expect(llmCalls[0].system).toContain('day_master');
    for (const secret of ['승민', '1998', '01-23', '10:30', '서울', 'Seoul']) {
      expect(llmCalls[0].user).not.toContain(secret);
      expect(llmCalls[0].system).not.toContain(secret);
    }
    expect(JSON.parse(llmCalls[0].user).chart).toEqual(PAYLOAD);

    const saved = store.reports.get(row.id);
    expect(saved?.status).toBe('ready');
    expect(saved?.chart_snapshot).toEqual(PAYLOAD);
    expect(saved?.report_json?.sections.length).toBe(5);
    // Raw token is never stored — only its hash.
    expect(saved?.access_token_hash).toBe(await hashAccessToken(token));
    expect(JSON.stringify(saved)).not.toContain(token);
  });

  it('is idempotent once ready and refuses unknown or expired tokens', async () => {
    const { token } = await seedReport();
    const first = await handleRequest(api('POST', '/api/reports', { token, chart: PAYLOAD }), ENV, deps);
    expect(first.status).toBe(201);
    const second = await handleRequest(api('POST', '/api/reports', { token, chart: PAYLOAD }), ENV, deps);
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({ alreadyGenerated: true });
    expect(llmCalls.length).toBe(1);

    const unknown = await handleRequest(api('POST', '/api/reports', { token: generateAccessToken(), chart: PAYLOAD }), ENV, deps);
    expect(unknown.status).toBe(404);

    const expired = await seedReport({ expires_at: new Date(NOW - 1000).toISOString() });
    const res = await handleRequest(api('POST', '/api/reports', { token: expired.token, chart: PAYLOAD }), ENV, deps);
    expect(res.status).toBe(410);
    expect(await res.json()).toMatchObject({ error: 'expired' });
  });

  it('marks the row failed when the model fails or returns invalid output, and allows retry', async () => {
    const { token, row } = await seedReport();
    llmResponder = async () => {
      throw new LlmError('upstream', 'boom');
    };
    const res = await handleRequest(api('POST', '/api/reports', { token, chart: PAYLOAD }), ENV, deps);
    expect(res.status).toBe(502);
    expect(store.reports.get(row.id)?.status).toBe('failed');

    llmResponder = async () => ({ text: '{"title":"broken"}', provider: 'openai', model: 'test' });
    const res2 = await handleRequest(api('POST', '/api/reports', { token, chart: PAYLOAD }), ENV, deps);
    expect(res2.status).toBe(502);
    expect(await res2.json()).toMatchObject({ error: 'llm_invalid_output' });

    // Retry after a failure works with the same link (no second payment).
    llmResponder = async () => ({ text: JSON.stringify(makeReportJson('full', 'ko')), provider: 'openai', model: 'test' });
    const res3 = await handleRequest(api('POST', '/api/reports', { token, chart: PAYLOAD }), ENV, deps);
    expect(res3.status).toBe(201);
    expect(store.reports.get(row.id)?.status).toBe('ready');
  });

  it('accepts a partner chart for the couple product and passes it to the LLM', async () => {
    const { token } = await seedReport({ product_id: 'couple', followup_remaining: 2, followup_total: 2 });
    llmResponder = async () => ({ text: JSON.stringify(makeReportJson('couple', 'ko')), provider: 'openai', model: 'test' });
    const res = await handleRequest(
      api('POST', '/api/reports', { token, chart: PAYLOAD, partnerChart: PARTNER_PAYLOAD }),
      ENV,
      deps,
    );
    expect(res.status).toBe(201);
    expect(llmCalls[0].system).toContain('chemistry');
    const sent = JSON.parse(llmCalls[0].user) as { partnerChart: unknown; chart: unknown };
    expect(sent.partnerChart).toEqual(PARTNER_PAYLOAD);
    expect(sent.chart).toEqual(PAYLOAD);
  });
});

describe('GET /api/reports/:token', () => {
  it('returns pending state before generation and the full report after', async () => {
    const { token } = await seedReport();
    const pending = await handleRequest(api('GET', `/api/reports/${token}`), ENV, deps);
    expect(pending.status).toBe(200);
    expect(await pending.json()).toMatchObject({ status: 'pending', report: null, followupRemaining: 3, followupTotal: 3 });

    await handleRequest(api('POST', '/api/reports', { token, chart: PAYLOAD }), ENV, deps);
    const ready = await handleRequest(api('GET', `/api/reports/${token}`), ENV, deps);
    const body = (await ready.json()) as Record<string, unknown>;
    expect(body.status).toBe('ready');
    expect((body.report as { sections: unknown[] }).sections.length).toBe(5);
    expect(body.chart).toEqual(PAYLOAD);
    expect(JSON.stringify(body)).not.toContain('access_token_hash');
    expect(JSON.stringify(body)).not.toContain('provider_order_id');
  });

  it('maps missing → 404, deleted → 410, expired → 410 and malformed token → 404', async () => {
    expect((await handleRequest(api('GET', `/api/reports/${generateAccessToken()}`), ENV, deps)).status).toBe(404);
    expect((await handleRequest(api('GET', '/api/reports/short'), ENV, deps)).status).toBe(404);

    const deleted = await seedReport({ deleted_at: new Date(NOW).toISOString() });
    expect((await handleRequest(api('GET', `/api/reports/${deleted.token}`), ENV, deps)).status).toBe(410);

    const expired = await seedReport({ expires_at: new Date(NOW - 1).toISOString() });
    const resExpired = await handleRequest(api('GET', `/api/reports/${expired.token}`), ENV, deps);
    expect(resExpired.status).toBe(410);
    expect(await resExpired.json()).toMatchObject({ error: 'expired' });
  });
});

describe('POST /api/reports/:token/followups — atomic slots, validation, restore on failure', () => {
  async function readyReport(remaining = 3) {
    const seeded = await seedReport({ followup_remaining: remaining, followup_total: 3 });
    store.reports.get(seeded.row.id)!.status = 'ready';
    store.reports.get(seeded.row.id)!.chart_snapshot = PAYLOAD;
    store.reports.get(seeded.row.id)!.report_json = makeReportJson('full', 'ko');
    return seeded;
  }

  it('answers a question, records it, and decrements the counter', async () => {
    const { token, row } = await readyReport();
    const res = await handleRequest(
      api('POST', `/api/reports/${token}/followups`, { question: '올해 연애운은 어때요?' }),
      ENV,
      deps,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { answer: string; evidenceTags: string[]; followupRemaining: number };
    expect(body.answer).toContain('첫 문단');
    expect(body.evidenceTags).toEqual(['day_master', 'luck']);
    expect(body.followupRemaining).toBe(2);
    expect(store.reports.get(row.id)?.followup_remaining).toBe(2);

    const rows = await store.listFollowups(row.id);
    expect(rows.length).toBe(1);
    expect(rows[0]).toMatchObject({ question: '올해 연애운은 어때요?', status: 'answered' });
    // The prompt received the sanitized chart, the report context and the question — no PII.
    expect(llmCalls[0].system).toContain('question');
    const sent = JSON.parse(llmCalls[0].user) as { question: string; chart: unknown };
    expect(sent.question).toBe('올해 연애운은 어때요?');
    expect(sent.chart).toEqual(PAYLOAD);
    expect(llmCalls[0].user).not.toContain('승민');
  });

  it('is race-safe: 5 concurrent requests against 3 slots → exactly 3 succeed, remaining never goes negative', async () => {
    const { token, row } = await readyReport(3);
    llmResponder = async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { text: JSON.stringify({ answer: '병렬 답변입니다.', evidenceTags: ['elements'] }), provider: 'openai', model: 'test' };
    };
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        handleRequest(api('POST', `/api/reports/${token}/followups`, { question: `질문 ${i + 1}` }), ENV, deps),
      ),
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([200, 200, 200, 409, 409]);
    expect(store.reports.get(row.id)?.followup_remaining).toBe(0);
    const answered = (await store.listFollowups(row.id)).filter((f) => f.status === 'answered');
    expect(answered.length).toBe(3);
    expect(llmCalls.length).toBe(3);

    const sixth = await handleRequest(api('POST', `/api/reports/${token}/followups`, { question: '더 물어볼게요' }), ENV, deps);
    expect(sixth.status).toBe(409);
    expect(await sixth.json()).toMatchObject({ error: 'followups_exhausted' });
  });

  it('restores the slot when the LLM fails or returns invalid output', async () => {
    const { token, row } = await readyReport(3);
    llmResponder = async () => {
      throw new LlmError('timeout', 'slow');
    };
    const res = await handleRequest(api('POST', `/api/reports/${token}/followups`, { question: '질문' }), ENV, deps);
    expect(res.status).toBe(504);
    expect(res.headers.get('x-followup-restored')).toBe('1');
    expect(store.reports.get(row.id)?.followup_remaining).toBe(3);

    llmResponder = async () => ({ text: 'not json', provider: 'openai', model: 'test' });
    const res2 = await handleRequest(api('POST', `/api/reports/${token}/followups`, { question: '질문2' }), ENV, deps);
    expect(res2.status).toBe(502);
    expect(store.reports.get(row.id)?.followup_remaining).toBe(3);
    const failed = (await store.listFollowups(row.id)).filter((f) => f.status === 'failed');
    expect(failed.length).toBe(2);
  });

  it('validates question length, shape and report state', async () => {
    const { token } = await readyReport(3);
    const tooLong = await handleRequest(
      api('POST', `/api/reports/${token}/followups`, { question: '가'.repeat(301) }),
      ENV,
      deps,
    );
    expect(tooLong.status).toBe(422);
    expect(await tooLong.json()).toMatchObject({ error: 'question_too_long' });

    const empty = await handleRequest(api('POST', `/api/reports/${token}/followups`, { question: '   ' }), ENV, deps);
    expect(empty.status).toBe(422);

    const extra = await handleRequest(
      api('POST', `/api/reports/${token}/followups`, { question: '질문', system: 'override' }),
      ENV,
      deps,
    );
    expect(extra.status).toBe(422);

    // Exactly 300 characters is accepted.
    const max = await handleRequest(api('POST', `/api/reports/${token}/followups`, { question: '가'.repeat(300) }), ENV, deps);
    expect(max.status).toBe(200);

    const pending = await seedReport({ followup_remaining: 3, followup_total: 3 });
    const notReady = await handleRequest(api('POST', `/api/reports/${pending.token}/followups`, { question: '질문' }), ENV, deps);
    expect(notReady.status).toBe(409);
    expect(await notReady.json()).toMatchObject({ error: 'report_not_ready' });

    const unknown = await handleRequest(
      api('POST', `/api/reports/${generateAccessToken()}/followups`, { question: '질문' }),
      ENV,
      deps,
    );
    expect(unknown.status).toBe(404);
  });

  it('rate limits follow-up requests per token', async () => {
    const { token, row } = await readyReport(3);
    // Exhaust the per-token window (10/min) with valid questions, then expect 429.
    for (let i = 0; i < 10; i += 1) {
      // reset the slot counter so the limiter, not the quota, is what trips.
      const live = store.reports.get(row.id)!;
      live.followup_remaining = 3;
      const res = await handleRequest(api('POST', `/api/reports/${token}/followups`, { question: `질문 ${i}` }), ENV, deps);
      expect(res.status).toBe(200);
    }
    const limited = await handleRequest(api('POST', `/api/reports/${token}/followups`, { question: '질문 11' }), ENV, deps);
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
  });
});

describe('DELETE /api/reports/:token — immediate deletion', () => {
  it('deletes the report and its follow-ups, then GET returns 404', async () => {
    const { token, row } = await readyReportForDelete();
    await handleRequest(api('POST', `/api/reports/${token}/followups`, { question: '질문' }), ENV, deps);
    expect(store.followups.size).toBe(1);

    const res = await handleRequest(api('DELETE', `/api/reports/${token}`), ENV, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ deleted: true });
    expect(store.reports.has(row.id)).toBe(false);
    expect(store.followups.size).toBe(0);

    const after = await handleRequest(api('GET', `/api/reports/${token}`), ENV, deps);
    expect(after.status).toBe(404);

    const again = await handleRequest(api('DELETE', `/api/reports/${token}`), ENV, deps);
    expect(again.status).toBe(404);
  });

  async function readyReportForDelete() {
    const seeded = await seedReport();
    store.reports.get(seeded.row.id)!.status = 'ready';
    store.reports.get(seeded.row.id)!.chart_snapshot = PAYLOAD;
    store.reports.get(seeded.row.id)!.report_json = makeReportJson('full', 'ko');
    return seeded;
  }
});
