/**
 * Browser client for the M2 report API (Cloudflare Worker).
 *
 * The base URL comes from VITE_API_BASE_URL at build time. While it is empty the site stays
 * 100% on-device (CSP connect-src 'none') and the viewer shows the sample-report preview only.
 */
import type { Lang } from '../engine/types';
import type { SanitizedChartPayload } from '../engine/payload';
import type { EvidenceTag, ProductId, ReportContent } from './schema';

export type LiveReportStatus = 'pending' | 'generating' | 'ready' | 'failed' | 'deleted';

export interface LiveFollowupItem {
  id: string;
  question: string;
  answer: string | null;
  evidenceTags: EvidenceTag[];
  status: string;
  createdAt: string;
}

export interface LiveReportResponse {
  status: LiveReportStatus;
  productId: ProductId;
  lang: Lang;
  chart: SanitizedChartPayload | null;
  partnerChart: SanitizedChartPayload | null;
  report: ReportContent | null;
  followups: LiveFollowupItem[];
  followupRemaining: number;
  followupTotal: number;
  createdAt: string;
  expiresAt: string;
}

export interface LiveFollowupResponse {
  question: string;
  answer: string;
  evidenceTags: EvidenceTag[];
  followupRemaining: number;
  followupTotal: number;
}

export class ReportApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ReportApiError';
    this.status = status;
    this.code = code;
  }
}

export function getApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
  return raw.trim().replace(/\/+$/, '');
}

export function isApiConfigured(): boolean {
  return getApiBase().length > 0;
}

async function requestJson<T>(path: string, init: RequestInit, timeoutMs: number): Promise<T> {
  const base = getApiBase();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        accept: 'application/json',
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(init.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    clearTimeout(timer);
    throw new ReportApiError(0, 'network', 'The report server could not be reached.');
  }
  clearTimeout(timer);

  let data: unknown = null;
  try {
    data = (await res.json()) as unknown;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = (data ?? {}) as { error?: string; message?: string };
    throw new ReportApiError(res.status, err.error ?? 'unknown_error', err.message ?? `Server responded ${res.status}.`);
  }
  return data as T;
}

export function apiGetReport(token: string): Promise<LiveReportResponse> {
  return requestJson<LiveReportResponse>(`/api/reports/${encodeURIComponent(token)}`, { method: 'GET' }, 20000);
}

export function apiCreateReport(
  token: string,
  chart: SanitizedChartPayload,
  partnerChart?: SanitizedChartPayload | null,
): Promise<LiveReportResponse> {
  const body: Record<string, unknown> = { token, chart };
  if (partnerChart) body.partnerChart = partnerChart;
  return requestJson<LiveReportResponse>(
    '/api/reports',
    { method: 'POST', body: JSON.stringify(body) },
    120000,
  );
}

export function apiAskFollowup(token: string, question: string): Promise<LiveFollowupResponse> {
  return requestJson<LiveFollowupResponse>(
    `/api/reports/${encodeURIComponent(token)}/followups`,
    { method: 'POST', body: JSON.stringify({ question }) },
    90000,
  );
}

export async function apiDeleteReport(token: string): Promise<void> {
  await requestJson<{ deleted: boolean }>(
    `/api/reports/${encodeURIComponent(token)}`,
    { method: 'DELETE' },
    20000,
  );
}
