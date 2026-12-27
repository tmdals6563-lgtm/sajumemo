/**
 * HTTP helpers for the M2 Worker: CORS allow-list, security headers, bounded JSON parsing and
 * constant-time comparison. No secrets, no logging of request bodies.
 */
import { allowedOrigins, type Env } from './env';

export type JsonValue = Record<string, unknown> | unknown[];

export interface ErrorBody {
  error: string;
  message: string;
}

export const SECURITY_HEADERS: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
};

export function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('origin');
  const headers: Record<string, string> = { vary: 'Origin' };
  if (!origin) return headers;
  if (allowedOrigins(env).includes(origin)) {
    headers['access-control-allow-origin'] = origin;
    headers['access-control-allow-methods'] = 'GET, POST, DELETE, OPTIONS';
    headers['access-control-allow-headers'] = 'content-type';
    headers['access-control-max-age'] = '86400';
  }
  return headers;
}

export function jsonResponse(
  request: Request,
  env: Env,
  status: number,
  body: JsonValue,
  extra: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...SECURITY_HEADERS,
      ...corsHeaders(request, env),
      ...extra,
    },
  });
}

export function errorResponse(
  request: Request,
  env: Env,
  status: number,
  code: string,
  message: string,
  extra: Record<string, string> = {},
): Response {
  return jsonResponse(request, env, status, { error: code, message }, extra);
}

export function noContentResponse(request: Request, env: Env): Response {
  return new Response(null, {
    status: 204,
    headers: { ...SECURITY_HEADERS, ...corsHeaders(request, env) },
  });
}

export function preflightResponse(request: Request, env: Env): Response {
  const origin = request.headers.get('origin');
  if (origin && !allowedOrigins(env).includes(origin)) {
    return errorResponse(request, env, 403, 'origin_not_allowed', 'This origin is not allowed.');
  }
  return new Response(null, { status: 204, headers: { ...SECURITY_HEADERS, ...corsHeaders(request, env) } });
}

export function clientIp(request: Request): string {
  const cf = request.headers.get('cf-connecting-ip');
  if (cf) return cf;
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return 'unknown';
}

export type BodyResult =
  | { ok: true; value: unknown; raw: string }
  | { ok: false; status: number; code: string; message: string };

export async function readJsonBody(request: Request, maxBytes: number): Promise<BodyResult> {
  const declared = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, status: 413, code: 'payload_too_large', message: 'Request body is too large.' };
  }
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return { ok: false, status: 400, code: 'invalid_body', message: 'Could not read request body.' };
  }
  if (raw.length > maxBytes) {
    return { ok: false, status: 413, code: 'payload_too_large', message: 'Request body is too large.' };
  }
  if (!raw.trim()) {
    return { ok: false, status: 400, code: 'invalid_json', message: 'Body must be JSON.' };
  }
  try {
    return { ok: true, value: JSON.parse(raw) as unknown, raw };
  } catch {
    return { ok: false, status: 400, code: 'invalid_json', message: 'Body must be JSON.' };
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Rejects any key not in the allow-list (strict request shapes). */
export function onlyKeys(obj: Record<string, unknown>, allowed: readonly string[]): string | null {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) return key;
  }
  return null;
}

/** Constant-time string comparison (for HMAC hex digests). Length itself is not secret. */
export function timingSafeEqualString(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i += 1) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

export async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
