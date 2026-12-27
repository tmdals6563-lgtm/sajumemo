/**
 * POST /api/webhooks/polar — payment provider webhook (Polar; the Lemon Squeezy variant uses
 * the same shape with its own secret header — see docs/SECURITY_ARCHITECTURE.md §4).
 * STUB FOR M3 (not deployed in M1). No secrets are stored in this repository.
 *
 * The ONLY place an order becomes `paid`:
 *  1. Read the RAW body string (no re-serialisation — HMAC covers exact bytes).
 *  2. Verify the HMAC-SHA256 signature with the webhook secret from the environment
 *     (POLAR_WEBHOOK_SECRET) using a constant-time comparison.
 *  3. Reject anything older than 5 minutes (replay window) using the signed timestamp header.
 *  4. Look up the order by provider metadata orderId; confirm amount & currency against
 *     SERVER_PRICES before flipping status to `paid` and issuing the entitlement.
 *  5. Respond 2xx quickly; the provider retries on non-2xx, so the handler must be idempotent.
 */
import { json, type HttpRequest, type HttpResponse } from '../_shared/types';

const WEBHOOK_TOLERANCE_SECONDS = 300;

function toHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Verifies a Polar-style webhook signature: `t=<unix seconds>,v1=<hex hmac-sha256(secret, `${t}.${body}`)>`.
 * Returns false for malformed, stale or mismatched signatures.
 */
export async function verifyPolarSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!signatureHeader || !secret) return false;
  const parts = new Map(
    signatureHeader.split(',').map((kv) => {
      const idx = kv.indexOf('=');
      return [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()] as const;
    }),
  );
  const timestamp = Number(parts.get('t'));
  const provided = parts.get('v1');
  if (!Number.isFinite(timestamp) || !provided) return false;
  if (Math.abs(nowSeconds - timestamp) > WEBHOOK_TOLERANCE_SECONDS) return false;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${rawBody}`));
  return timingSafeEqualHex(toHex(mac), provided.toLowerCase());
}

export async function handlePolarWebhook(req: HttpRequest): Promise<HttpResponse> {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed', message: 'Use POST.' });
  const secret = typeof process !== 'undefined' ? process.env?.POLAR_WEBHOOK_SECRET : undefined;
  if (!secret) {
    // M1/M2: the webhook is not wired yet. Fail closed — never accept an unsigned event.
    return json(501, {
      error: 'not_implemented_in_m1',
      message: 'Webhook verification requires POLAR_WEBHOOK_SECRET and the M3 database. Event ignored.',
    });
  }
  const ok = await verifyPolarSignature(req.rawBody, req.headers['x-polar-signature'] ?? req.headers['webhook-signature'], secret);
  if (!ok) return json(401, { error: 'invalid_signature', message: 'Webhook signature verification failed.' });
  // M3: parse the event, confirm amount/currency against SERVER_PRICES, mark order paid,
  //     create the entitlement and return 200. Any DB failure returns 500 so the provider retries.
  return json(501, { error: 'not_implemented_in_m1', message: 'Order persistence is added in M3.' });
}
