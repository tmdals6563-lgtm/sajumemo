/**
 * GET /api/entitlements?orderId=… — read the server-side entitlement for an order.
 * STUB FOR M3 (not deployed in M1).
 *
 * The browser never decides whether an order is paid. It asks this endpoint (with the
 * order's access token) and the server answers from the database row that only a verified
 * payment webhook can mark `active`. Requests carrying only `?paid=true` are rejected.
 */
import { json, type HttpRequest, type HttpResponse } from './_shared/types';

export async function getEntitlement(req: HttpRequest): Promise<HttpResponse> {
  if (req.method !== 'GET') return json(405, { error: 'method_not_allowed', message: 'Use GET.' });
  // Explicit reminder: client-supplied "paid" flags are ignored by design.
  void req.query.paid;
  if (!req.auth?.entitlementToken) {
    return json(401, { error: 'entitlement_token_required', message: 'A signed entitlement token is required.' });
  }
  return json(501, {
    error: 'not_implemented_in_m1',
    message: 'Entitlement storage is added in M3 together with payment webhooks.',
  });
}
