/**
 * SajuMemo M2 — Cloudflare Worker entry point (fetch router).
 *
 * Routes:
 *   GET    /api/health
 *   POST   /api/reports/free            → free public AI report (origin + IP-hash daily quota + cache)
 *   POST   /api/reports
 *   GET    /api/reports/:token
 *   POST   /api/reports/:token/followups
 *   DELETE /api/reports/:token
 *   POST   /api/webhooks/lemonsqueezy
 *
 * Deploy: `wrangler deploy` with api/wrangler.toml (see api/wrangler.toml.example) and secrets from
 * api/.env.example. Nothing in this file contains a secret.
 */
import type { Env } from './_shared/env';
import { freeReportDailyLimit } from './_shared/env';
import { errorResponse, jsonResponse, preflightResponse } from './_shared/http';
import { resolveProvider, type LlmRequest, type LlmResult } from './_shared/llm';
import { createSupabaseStore, SupabaseError, type ReportStore } from './_shared/store';
import { handleCreateFreeReport, type SendFreeEmail } from './freeReports';
import {
  handleCreateReport,
  handleDeleteReport,
  handleFollowup,
  handleGetReport,
  type ReportDeps,
} from './reports';
import { handleLemonSqueezyWebhook, type SendReportEmail } from './webhooks/lemonsqueezy';

export interface WorkerDeps {
  store?: ReportStore;
  callLlm?: (env: Env, req: LlmRequest) => Promise<LlmResult>;
  sendEmail?: SendReportEmail;
  sendFreeEmail?: SendFreeEmail;
  now?: () => number;
}

function notFound(request: Request, env: Env): Response {
  return errorResponse(request, env, 404, 'not_found', 'No such endpoint.');
}

function methodNotAllowed(request: Request, env: Env, allow: string): Response {
  return errorResponse(request, env, 405, 'method_not_allowed', 'Method not allowed.', { allow });
}

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export async function handleRequest(request: Request, env: Env, deps: WorkerDeps = {}): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') return preflightResponse(request, env);

  if (path === '/api/health') {
    if (method !== 'GET') return methodNotAllowed(request, env, 'GET');
    const resolved = resolveProvider(env);
    return jsonResponse(request, env, 200, {
      ok: true,
      service: 'sajumemo-api',
      m2: true,
      freeReports: true,
      llmProvider: resolved ? resolved.provider : null,
      llmConfigured: resolved !== null,
      llmModel: resolved ? resolved.model : null,
      emailConfigured: Boolean(env.RESEND_API_KEY),
      freeDailyLimit: freeReportDailyLimit(env),
    });
  }

  const isWebhook = path === '/api/webhooks/lemonsqueezy';
  const isFreeReports = path === '/api/reports/free';
  const reportsRoot = path === '/api/reports';
  const reportToken = /^\/api\/reports\/([^/]+)$/.exec(path);
  const followupToken = /^\/api\/reports\/([^/]+)\/followups$/.exec(path);

  if (!isWebhook && !isFreeReports && !reportsRoot && !reportToken && !followupToken) {
    return notFound(request, env);
  }

  // Resolve the store once per request; a missing config fails closed with 503.
  let store: ReportStore;
  if (deps.store) {
    store = deps.store;
  } else {
    try {
      store = createSupabaseStore(env);
    } catch (error) {
      if (error instanceof SupabaseError) {
        return errorResponse(request, env, 503, 'storage_not_configured', 'The report database is not configured.');
      }
      throw error;
    }
  }
  const reportDeps: ReportDeps = { store, callLlm: deps.callLlm, now: deps.now };

  if (isWebhook) {
    if (method !== 'POST') return methodNotAllowed(request, env, 'POST');
    return handleLemonSqueezyWebhook(request, env, { ...reportDeps, sendEmail: deps.sendEmail });
  }

  if (isFreeReports) {
    if (method !== 'POST') return methodNotAllowed(request, env, 'POST');
    return handleCreateFreeReport(request, env, {
      store,
      callLlm: deps.callLlm,
      sendFreeEmail: deps.sendFreeEmail,
      now: deps.now,
    });
  }

  if (reportsRoot) {
    if (method !== 'POST') return methodNotAllowed(request, env, 'POST');
    return handleCreateReport(request, env, reportDeps);
  }

  if (followupToken) {
    if (method !== 'POST') return methodNotAllowed(request, env, 'POST');
    const token = safeDecode(followupToken[1]);
    if (token === null) return notFound(request, env);
    return handleFollowup(request, env, reportDeps, token);
  }

  if (reportToken) {
    const token = safeDecode(reportToken[1]);
    if (token === null) return notFound(request, env);
    if (method === 'GET') return handleGetReport(request, env, reportDeps, token);
    if (method === 'DELETE') return handleDeleteReport(request, env, reportDeps, token);
    return methodNotAllowed(request, env, 'GET, DELETE');
  }

  return notFound(request, env);
}

export default {
  async fetch(request: Request, env: Env, ctx?: unknown): Promise<Response> {
    void ctx;
    try {
      return await handleRequest(request, env);
    } catch {
      return errorResponse(request, env, 500, 'internal_error', 'Unexpected server error.');
    }
  },
};
