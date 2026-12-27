/**
 * Storage layer for the M2 Worker.
 *
 * `SupabaseReportStore` talks to Supabase's PostgREST endpoint with the service_role key
 * (server-only; RLS has no policies for anon/authenticated, so this key is the only way in).
 * The atomic follow-up decrement is a Postgres RPC (`consume_followup_slot`) — see
 * supabase/migrations/0001_sajumemo_m2.sql.
 *
 * `ReportStore` is an interface so the router can be tested against an in-memory double.
 */
import type { SanitizedChartPayload } from '../../src/engine/payload';
import type { ReportContent, EvidenceTag, ProductId } from '../../src/report/schema';
import type { Lang } from '../../src/engine/types';
import type { Env } from './env';
import type { FetchLike } from './llm';

export type ReportStatus = 'pending' | 'generating' | 'ready' | 'failed' | 'deleted';
export type FollowupStatus = 'pending' | 'answered' | 'failed';
export type WebhookEventStatus = 'received' | 'processed' | 'failed' | 'ignored';

export interface ReportRow {
  id: string;
  access_token_hash: string;
  product_id: ProductId;
  lang: Lang;
  chart_snapshot: SanitizedChartPayload | null;
  partner_chart_snapshot: SanitizedChartPayload | null;
  report_json: ReportContent | null;
  status: ReportStatus;
  followup_remaining: number;
  followup_total: number;
  provider_order_id: string | null;
  provider_event_id: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
  deleted_at: string | null;
  email_delivery_status: string | null;
}

export interface FollowupRow {
  id: string;
  report_id: string;
  question: string;
  answer: string | null;
  evidence_tags: EvidenceTag[];
  status: FollowupStatus;
  created_at: string;
  answered_at: string | null;
}

export interface WebhookEventRow {
  id: string;
  provider: string;
  idempotency_key: string;
  event_name: string;
  status: WebhookEventStatus;
  payload_sha256: string;
  error_code: string | null;
  received_at: string;
  processed_at: string | null;
}

export interface NewReportRow {
  access_token_hash: string;
  product_id: ProductId;
  lang: Lang;
  followup_remaining: number;
  followup_total: number;
  provider_order_id: string | null;
  provider_event_id: string | null;
  expires_at: string;
}

export interface ReportStore {
  findReportByTokenHash(hash: string): Promise<ReportRow | null>;
  findReportByOrderId(orderId: string): Promise<ReportRow | null>;
  insertReport(row: NewReportRow): Promise<ReportRow>;
  /** Conditional update when expectedStatus is given — returns null when no row matched. */
  updateReport(id: string, patch: Partial<ReportRow>, expectedStatus?: ReportStatus): Promise<ReportRow | null>;
  /** Hard delete; report_followups rows go with it via ON DELETE CASCADE. */
  deleteReport(id: string): Promise<void>;
  /** Number of report rows created with this provider_event_id (free daily IP-hash quota). */
  countReportsByProviderEventId(providerEventId: string): Promise<number>;
  listFollowups(reportId: string): Promise<FollowupRow[]>;
  insertFollowup(
    reportId: string,
    question: string,
    answer: string | null,
    evidenceTags: EvidenceTag[],
    status: FollowupStatus,
  ): Promise<FollowupRow>;
  /** Atomic slot decrement (DB RPC). Returns the remaining count, or null when no slot was available. */
  consumeFollowupSlot(reportId: string): Promise<number | null>;
  /** Gives a consumed slot back after a failed generation (never above followup_total). */
  restoreFollowupSlot(reportId: string): Promise<void>;
  beginWebhookEvent(
    provider: string,
    idempotencyKey: string,
    eventName: string,
    payloadSha256: string,
  ): Promise<{ inserted: boolean; row: WebhookEventRow | null }>;
  finishWebhookEvent(id: string, status: WebhookEventStatus, errorCode?: string | null): Promise<void>;
  retryWebhookEvent(id: string): Promise<void>;
}

export class SupabaseError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'SupabaseError';
    this.status = status;
  }
}

export function createSupabaseStore(env: Env, fetchImpl: FetchLike = fetch): ReportStore {
  const url = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) {
    throw new SupabaseError(503, 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured.');
  }
  const base = `${url}/rest/v1`;

  async function request(path: string, init: RequestInit = {}): Promise<unknown> {
    const headers: Record<string, string> = {
      apikey: key,
      authorization: `Bearer ${key}`,
      accept: 'application/json',
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...((init.headers as Record<string, string> | undefined) ?? {}),
    };
    let res: Response;
    try {
      res = await fetchImpl(`${base}/${path}`, { ...init, headers });
    } catch (error) {
      throw new SupabaseError(502, `Database unreachable: ${error instanceof Error ? error.name : 'network'}`);
    }
    if (!res.ok) {
      let detail = '';
      try {
        detail = (await res.text()).slice(0, 200);
      } catch {
        /* ignore */
      }
      throw new SupabaseError(res.status, `Database responded ${res.status}${detail ? `: ${detail}` : ''}`);
    }
    if (res.status === 204) return null;
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return null;
    }
  }

  const asArray = (value: unknown): Record<string, unknown>[] =>
    Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
  const first = (value: unknown): ReportRow | null => {
    const rows = asArray(value);
    return rows.length > 0 ? (rows[0] as unknown as ReportRow) : null;
  };

  return {
    async findReportByTokenHash(hash) {
      const q = `reports?access_token_hash=eq.${encodeURIComponent(hash)}&limit=1`;
      return first(await request(q, { method: 'GET' }));
    },

    async findReportByOrderId(orderId) {
      const q = `reports?provider_order_id=eq.${encodeURIComponent(orderId)}&limit=1`;
      return first(await request(q, { method: 'GET' }));
    },

    async insertReport(row) {
      const res = await request('reports', {
        method: 'POST',
        headers: { prefer: 'return=representation' },
        body: JSON.stringify(row),
      });
      const created = first(res);
      if (!created) throw new SupabaseError(500, 'Report insert returned no row.');
      return created;
    },

    async updateReport(id, patch, expectedStatus) {
      let q = `reports?id=eq.${encodeURIComponent(id)}`;
      if (expectedStatus) q += `&status=eq.${encodeURIComponent(expectedStatus)}`;
      const res = await request(q, {
        method: 'PATCH',
        headers: { prefer: 'return=representation' },
        body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
      });
      return first(res);
    },

    async deleteReport(id) {
      await request(`reports?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    },

    async countReportsByProviderEventId(providerEventId) {
      // HEAD + Prefer: count=exact → Content-Range like "0-4/12" (or "*/0" when empty).
      const q = `reports?provider_event_id=eq.${encodeURIComponent(providerEventId)}&select=id`;
      let res: Response;
      try {
        res = await fetchImpl(`${base}/${q}`, {
          method: 'HEAD',
          headers: {
            apikey: key,
            authorization: `Bearer ${key}`,
            prefer: 'count=exact',
          },
        });
      } catch (error) {
        throw new SupabaseError(502, `Database unreachable: ${error instanceof Error ? error.name : 'network'}`);
      }
      if (!res.ok) throw new SupabaseError(res.status, `Database responded ${res.status}.`);
      const range = res.headers.get('content-range') ?? '';
      const total = Number(range.split('/')[1]);
      if (!Number.isFinite(total) || total < 0) {
        throw new SupabaseError(500, 'Database count response was missing Content-Range.');
      }
      return total;
    },

    async listFollowups(reportId) {
      const q = `report_followups?report_id=eq.${encodeURIComponent(reportId)}&order=created_at.asc`;
      const res = await request(q, { method: 'GET' });
      return asArray(res) as unknown as FollowupRow[];
    },

    async insertFollowup(reportId, question, answer, evidenceTags, status) {
      const body = {
        report_id: reportId,
        question,
        answer,
        evidence_tags: evidenceTags,
        status,
        answered_at: status === 'answered' ? new Date().toISOString() : null,
      };
      const res = await request('report_followups', {
        method: 'POST',
        headers: { prefer: 'return=representation' },
        body: JSON.stringify(body),
      });
      const rows = asArray(res);
      if (rows.length === 0) throw new SupabaseError(500, 'Follow-up insert returned no row.');
      return rows[0] as unknown as FollowupRow;
    },

    async consumeFollowupSlot(reportId) {
      const res = await request('rpc/consume_followup_slot', {
        method: 'POST',
        body: JSON.stringify({ p_report_id: reportId }),
      });
      // SQL function returns table(remaining integer) → PostgREST gives [{remaining: n}] or [].
      if (Array.isArray(res)) {
        const row = res[0] as unknown;
        if (row === null || row === undefined) return null;
        if (typeof row === 'number') return row;
        if (typeof row === 'object') {
          const value = (row as Record<string, unknown>).remaining ?? (row as Record<string, unknown>).consume_followup_slot;
          return typeof value === 'number' ? value : null;
        }
        return null;
      }
      if (typeof res === 'number') return res;
      return null;
    },

    async restoreFollowupSlot(reportId) {
      await request('rpc/restore_followup_slot', {
        method: 'POST',
        body: JSON.stringify({ p_report_id: reportId }),
      });
    },

    async beginWebhookEvent(provider, idempotencyKey, eventName, payloadSha256) {
      const res = await request('webhook_events?on_conflict=idempotency_key', {
        method: 'POST',
        headers: { prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({ provider, idempotency_key: idempotencyKey, event_name: eventName, payload_sha256: payloadSha256 }),
      });
      const insertedRows = asArray(res);
      if (insertedRows.length > 0) return { inserted: true, row: insertedRows[0] as unknown as WebhookEventRow };
      const existing = asArray(
        await request(`webhook_events?idempotency_key=eq.${encodeURIComponent(idempotencyKey)}&limit=1`, { method: 'GET' }),
      );
      return { inserted: false, row: existing.length > 0 ? (existing[0] as unknown as WebhookEventRow) : null };
    },

    async finishWebhookEvent(id, status, errorCode = null) {
      await request(`webhook_events?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, error_code: errorCode, processed_at: new Date().toISOString() }),
      });
    },

    async retryWebhookEvent(id) {
      await request(`webhook_events?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'received', error_code: null }),
      });
    },
  };
}
