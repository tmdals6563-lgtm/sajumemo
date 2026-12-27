/**
 * In-memory ReportStore used by unit tests (never wired into the production Worker).
 * `consumeFollowupSlot` mirrors the Postgres RPC: after an await tick (simulating lock wait),
 * it re-checks `followup_remaining > 0` and decrements in one synchronous step, so concurrent
 * callers can never drive the count below zero.
 */
import type { ReportContent } from '../../src/report/schema';
import { SupabaseError } from './store';
import type {
  FollowupRow,
  FollowupStatus,
  NewReportRow,
  ReportRow,
  ReportStatus,
  ReportStore,
  WebhookEventRow,
  WebhookEventStatus,
} from './store';

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

export type MemorySeedReport = Partial<ReportRow> &
  Omit<NewReportRow, 'provider_order_id' | 'provider_event_id'> & {
    provider_order_id?: string | null;
    provider_event_id?: string | null;
  };

export interface MemoryStore extends ReportStore {
  reports: Map<string, ReportRow>;
  followups: Map<string, FollowupRow>;
  webhookEvents: Map<string, WebhookEventRow>;
  seedReport(row: MemorySeedReport): ReportRow;
}

let counter = 0;
const nextId = (prefix: string): string => `${prefix}-${(counter += 1).toString().padStart(4, '0')}`;

export function createMemoryStore(now: () => number = Date.now): MemoryStore {
  const reports = new Map<string, ReportRow>();
  const followups = new Map<string, FollowupRow>();
  const webhookEvents = new Map<string, WebhookEventRow>();
  const iso = (): string => new Date(now()).toISOString();

  function seedReport(row: MemorySeedReport): ReportRow {
    const full: ReportRow = {
      id: row.id ?? nextId('rep'),
      access_token_hash: row.access_token_hash,
      product_id: row.product_id,
      lang: row.lang,
      chart_snapshot: row.chart_snapshot ?? null,
      partner_chart_snapshot: row.partner_chart_snapshot ?? null,
      report_json: (row.report_json as ReportContent | null) ?? null,
      status: (row.status as ReportStatus | undefined) ?? 'pending',
      followup_remaining: row.followup_remaining,
      followup_total: row.followup_total,
      provider_order_id: row.provider_order_id ?? null,
      provider_event_id: row.provider_event_id ?? null,
      created_at: row.created_at ?? iso(),
      updated_at: row.updated_at ?? iso(),
      expires_at: row.expires_at,
      deleted_at: row.deleted_at ?? null,
      email_delivery_status: row.email_delivery_status ?? null,
    };
    reports.set(full.id, full);
    return full;
  }

  return {
    reports,
    followups,
    webhookEvents,
    seedReport,

    async findReportByTokenHash(hash) {
      for (const row of reports.values()) if (row.access_token_hash === hash) return { ...row };
      return null;
    },

    async findReportByOrderId(orderId) {
      for (const row of reports.values()) if (row.provider_order_id === orderId) return { ...row };
      return null;
    },

    async insertReport(row) {
      // Mirror the unique index on reports(provider_order_id) where not null.
      if (row.provider_order_id) {
        for (const existing of reports.values()) {
          if (existing.provider_order_id === row.provider_order_id) {
            throw new SupabaseError(409, 'duplicate provider_order_id');
          }
        }
      }
      const full = seedReport(row);
      return { ...full };
    },

    async updateReport(id, patch, expectedStatus) {
      const row = reports.get(id);
      if (!row) return null;
      if (expectedStatus && row.status !== expectedStatus) return null;
      const next: ReportRow = { ...row, ...patch, id: row.id, updated_at: iso() };
      reports.set(id, next);
      return { ...next };
    },

    async deleteReport(id) {
      reports.delete(id);
      for (const [fid, f] of followups) if (f.report_id === id) followups.delete(fid);
    },

    async countReportsByProviderEventId(providerEventId) {
      let n = 0;
      for (const row of reports.values()) if (row.provider_event_id === providerEventId) n += 1;
      return n;
    },

    async listFollowups(reportId) {
      return [...followups.values()]
        .filter((f) => f.report_id === reportId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
        .map((f) => ({ ...f }));
    },

    async insertFollowup(reportId, question, answer, evidenceTags, status) {
      const row: FollowupRow = {
        id: nextId('fu'),
        report_id: reportId,
        question,
        answer,
        evidence_tags: [...evidenceTags],
        status,
        created_at: iso(),
        answered_at: status === 'answered' ? iso() : null,
      };
      followups.set(row.id, row);
      return { ...row };
    },

    async consumeFollowupSlot(reportId) {
      await tick(); // simulate the row-lock wait before the atomic check-and-decrement
      const row = reports.get(reportId);
      if (!row) return null;
      if (row.deleted_at !== null) return null;
      if (Date.parse(row.expires_at) <= now()) return null;
      if (row.status !== 'ready') return null;
      if (!(row.followup_remaining > 0)) return null;
      row.followup_remaining -= 1;
      row.updated_at = iso();
      return row.followup_remaining;
    },

    async restoreFollowupSlot(reportId) {
      const row = reports.get(reportId);
      if (!row) return;
      if (row.followup_remaining < row.followup_total) {
        row.followup_remaining += 1;
        row.updated_at = iso();
      }
    },

    async beginWebhookEvent(provider, idempotencyKey, eventName, payloadSha256) {
      for (const row of webhookEvents.values()) {
        if (row.idempotency_key === idempotencyKey) return { inserted: false, row: { ...row } };
      }
      const row: WebhookEventRow = {
        id: nextId('wh'),
        provider,
        idempotency_key: idempotencyKey,
        event_name: eventName,
        status: 'received' satisfies WebhookEventStatus,
        payload_sha256: payloadSha256,
        error_code: null,
        received_at: iso(),
        processed_at: null,
      };
      webhookEvents.set(row.id, row);
      return { inserted: true, row: { ...row } };
    },

    async finishWebhookEvent(id, status, errorCode = null) {
      const row = webhookEvents.get(id);
      if (!row) return;
      row.status = status;
      row.error_code = errorCode;
      row.processed_at = iso();
    },

    async retryWebhookEvent(id) {
      const row = webhookEvents.get(id);
      if (!row) return;
      row.status = 'received';
      row.error_code = null;
    },
  };
}

export type { FollowupStatus };
