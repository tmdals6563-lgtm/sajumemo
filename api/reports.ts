/**
 * POST /api/reports — generate a paid AI report from the SANITIZED chart payload.
 * STUB FOR M2 (not deployed in M1). No secrets are stored in this repository.
 *
 * Expected flow (docs/SECURITY_ARCHITECTURE.md §3, §5):
 *  1. Authenticate the request: the opaque entitlement token issued after payment (M3) or a
 *     signed-in session that owns a paid order. A query flag is never consulted.
 *  2. Server-side check: the entitlement exists, status = 'active' and generationsUsed < quota.
 *  3. Validate the body with assertSanitizedChartPayload — reject unknown fields so no raw
 *     birth date/time/nickname/city can reach the AI provider.
 *  4. Call the AI provider with the server-held key (OPENAI_API_KEY or similar, from env),
 *     a fixed system prompt and a JSON-schema output; no user identifiers are passed.
 *  5. Store the generated report keyed by orderId, increment generationsUsed, return the report.
 *     Do NOT log request bodies containing chart data beyond the retention window.
 */
import { assertSanitizedChartPayload, PayloadRejectedError } from './_shared/sanitized';
import { json, type HttpRequest, type HttpResponse } from './_shared/types';

export async function generateReport(req: HttpRequest): Promise<HttpResponse> {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed', message: 'Use POST.' });

  // 1) Authorization is checked server-side; there is no M1 runtime to do it yet.
  if (!req.auth?.entitlementToken) {
    return json(401, { error: 'entitlement_required', message: 'A paid, unused entitlement is required.' });
  }

  // 2) Validate the sanitized payload (never parse free-form text into the prompt).
  let parsed: unknown;
  try {
    parsed = JSON.parse(req.rawBody);
  } catch {
    return json(400, { error: 'invalid_json', message: 'Body must be JSON.' });
  }
  try {
    assertSanitizedChartPayload(parsed);
  } catch (error) {
    if (error instanceof PayloadRejectedError) {
      return json(422, { error: 'payload_rejected', message: error.message });
    }
    throw error;
  }

  // 3) M2: verify the entitlement row, call the AI provider with its env-held key, store the report.
  return json(501, {
    error: 'not_implemented_in_m1',
    message: 'AI reports are planned for M2. Nothing was sent to any AI provider.',
  });
}
