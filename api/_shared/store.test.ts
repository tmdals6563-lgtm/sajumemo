import { describe, expect, it } from 'vitest';
import type { Env } from './env';
import { createSupabaseStore, SupabaseError } from './store';

interface Captured {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

function makeFetch(responses: Array<{ status?: number; body?: unknown } | ((req: Captured) => { status?: number; body?: unknown })>) {
  const calls: Captured[] = [];
  const fetchImpl = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => {
      headers[k] = v;
    });
    const captured: Captured = {
      url,
      method: (init?.method ?? 'GET').toUpperCase(),
      headers,
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    };
    calls.push(captured);
    const next = responses[Math.min(calls.length - 1, responses.length - 1)];
    const result = typeof next === 'function' ? next(captured) : next;
    const status = result.status ?? 200;
    if (status === 204) return new Response(null, { status });
    const text = result.body === undefined ? '' : JSON.stringify(result.body);
    return new Response(text, { status, headers: { 'content-type': 'application/json' } });
  };
  return { fetchImpl, calls };
}

const ENV: Env = { SUPABASE_URL: 'https://proj.supabase.co/', SUPABASE_SERVICE_ROLE_KEY: 'service-role-test-key' };

describe('SupabaseReportStore (PostgREST request shapes)', () => {
  it('refuses to construct without credentials', () => {
    expect(() => createSupabaseStore({})).toThrow(SupabaseError);
  });

  it('calls the atomic follow-up RPC and maps [] to null (no slot)', async () => {
    const one = makeFetch([{ body: [{ remaining: 2 }] }, { body: [] }]);
    const store = createSupabaseStore(ENV, one.fetchImpl);
    expect(await store.consumeFollowupSlot('rep-1')).toBe(2);
    expect(one.calls[0].url).toBe('https://proj.supabase.co/rest/v1/rpc/consume_followup_slot');
    expect(one.calls[0].method).toBe('POST');
    expect(one.calls[0].body).toEqual({ p_report_id: 'rep-1' });
    expect(one.calls[0].headers.apikey).toBe('service-role-test-key');
    expect(one.calls[0].headers.authorization).toBe('Bearer service-role-test-key');
    expect(await store.consumeFollowupSlot('rep-1')).toBeNull();

    const scalar = makeFetch([{ body: 0 }]);
    expect(await createSupabaseStore(ENV, scalar.fetchImpl).consumeFollowupSlot('rep-1')).toBe(0);
  });

  it('sends a conditional PATCH so only one request can claim a pending report', async () => {
    const { fetchImpl, calls } = makeFetch([{ body: [{ id: 'rep-1', status: 'generating' }] }]);
    const store = createSupabaseStore(ENV, fetchImpl);
    const updated = await store.updateReport('rep-1', { status: 'generating', chart_snapshot: null }, 'pending');
    expect(updated?.status).toBe('generating');
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].url).toBe('https://proj.supabase.co/rest/v1/reports?id=eq.rep-1&status=eq.pending');
    expect(calls[0].headers.prefer).toBe('return=representation');
    expect((calls[0].body as Record<string, unknown>).status).toBe('generating');
    expect(typeof (calls[0].body as Record<string, unknown>).updated_at).toBe('string');
  });

  it('looks up by token hash (never the raw token) and hard-deletes reports', async () => {
    const { fetchImpl, calls } = makeFetch([{ body: [] }, { status: 204 }]);
    const store = createSupabaseStore(ENV, fetchImpl);
    expect(await store.findReportByTokenHash('abc123')).toBeNull();
    expect(calls[0].url).toBe('https://proj.supabase.co/rest/v1/reports?access_token_hash=eq.abc123&limit=1');
    await store.deleteReport('rep-1');
    expect(calls[1].method).toBe('DELETE');
    expect(calls[1].url).toBe('https://proj.supabase.co/rest/v1/reports?id=eq.rep-1');
  });

  it('beginWebhookEvent uses on_conflict ignore-duplicates and reports duplicates', async () => {
    const existing = { id: 'evt-1', idempotency_key: 'ls:order_created:1001', status: 'processed' };
    const { fetchImpl, calls } = makeFetch([{ body: [existing] }, { body: [] }, { body: [existing] }]);
    const store = createSupabaseStore(ENV, fetchImpl);

    const first = await store.beginWebhookEvent('lemonsqueezy', 'ls:order_created:1001', 'order_created', 'f'.repeat(64));
    expect(first.inserted).toBe(true);
    expect(calls[0].url).toBe('https://proj.supabase.co/rest/v1/webhook_events?on_conflict=idempotency_key');
    expect(calls[0].headers.prefer).toBe('resolution=ignore-duplicates,return=representation');

    const second = await store.beginWebhookEvent('lemonsqueezy', 'ls:order_created:1001', 'order_created', 'f'.repeat(64));
    expect(second.inserted).toBe(false);
    expect(second.row?.status).toBe('processed');
    expect(calls[2].url).toContain('webhook_events?idempotency_key=eq.ls%3Aorder_created%3A1001');
  });

  it('inserts follow-ups with evidence tags and answered_at only when answered', async () => {
    const { fetchImpl, calls } = makeFetch([{ body: [{ id: 'fu-1', status: 'answered' }] }]);
    const store = createSupabaseStore(ENV, fetchImpl);
    await store.insertFollowup('rep-1', '질문', '답변', ['day_master'], 'answered');
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toBe('https://proj.supabase.co/rest/v1/report_followups');
    const body = calls[0].body as Record<string, unknown>;
    expect(body).toMatchObject({ report_id: 'rep-1', question: '질문', answer: '답변', evidence_tags: ['day_master'], status: 'answered' });
    expect(typeof body.answered_at).toBe('string');
  });

  it('counts free rows by provider_event_id with a HEAD + Prefer: count=exact request', async () => {
    const seen: Array<{ url: string; method: string; headers: Record<string, string> }> = [];
    const fetchImpl = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const headers: Record<string, string> = {};
      new Headers(init?.headers).forEach((v, k) => {
        headers[k] = v;
      });
      seen.push({ url, method: (init?.method ?? 'GET').toUpperCase(), headers });
      return new Response(null, { status: 200, headers: { 'content-range': '0-4/5' } });
    };
    const store = createSupabaseStore(ENV, fetchImpl);
    const marker = 'free-ip:2026-12-27:0123456789abcdef0123456789abcdef';
    expect(await store.countReportsByProviderEventId(marker)).toBe(5);
    expect(seen.length).toBe(1);
    expect(seen[0].method).toBe('HEAD');
    expect(seen[0].url).toBe(
      `https://proj.supabase.co/rest/v1/reports?provider_event_id=eq.${encodeURIComponent(marker)}&select=id`,
    );
    expect(seen[0].headers.prefer).toBe('count=exact');
    expect(seen[0].headers.apikey).toBe('service-role-test-key');

    const emptyFetch = async (): Promise<Response> =>
      new Response(null, { status: 200, headers: { 'content-range': '*/0' } });
    expect(await createSupabaseStore(ENV, emptyFetch).countReportsByProviderEventId(marker)).toBe(0);

    const brokenFetch = async (): Promise<Response> => new Response(null, { status: 200 });
    await expect(createSupabaseStore(ENV, brokenFetch).countReportsByProviderEventId(marker)).rejects.toBeInstanceOf(
      SupabaseError,
    );
  });

  it('surfaces database errors as SupabaseError', async () => {
    const { fetchImpl } = makeFetch([{ status: 500, body: { message: 'boom' } }]);
    const store = createSupabaseStore(ENV, fetchImpl);
    await expect(store.findReportByTokenHash('abc')).rejects.toBeInstanceOf(SupabaseError);
  });
});
