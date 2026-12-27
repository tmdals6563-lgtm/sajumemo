/**
 * POST /api/checkout — create a payment order and return a hosted checkout URL.
 * STUB FOR M3 (not deployed in M1). No secrets are stored in this repository.
 *
 * Expected flow (see docs/SECURITY_ARCHITECTURE.md §4):
 *  1. Validate the body against CheckoutRequest (productId ∈ product table, locale, idempotencyKey).
 *  2. Look up the PRICE ON THE SERVER from the product table — never accept an amount from the client.
 *  3. Insert an `orders` row with status = 'pending' (idempotent on idempotencyKey).
 *  4. Create a checkout session with the provider (Polar or Lemon Squeezy) using the
 *     server-side API key (`POLAR_API_KEY` / `LEMON_SQUEEZY_API_KEY`, injected from the host's
 *     secret store — never in code or the bundle), passing orderId in metadata.
 *  5. Return { checkoutUrl, orderId }. The client only ever redirects; it cannot mark anything paid.
 *
 * Environment (names only — set in the hosting dashboard when M3 starts):
 *   POLAR_API_KEY, POLAR_PRODUCT_ID_<PRODUCT>, POLAR_WEBHOOK_SECRET,
 *   LEMON_SQUEEZY_API_KEY, LEMON_SQUEEZY_STORE_ID, LEMON_SQUEEZY_VARIANT_ID_<PRODUCT>, LEMON_SQUEEZY_WEBHOOK_SECRET,
 *   DATABASE_URL (Postgres/Supabase service role — server-side only)
 */
import { json, type CheckoutRequest, type CheckoutResponse, type HttpRequest, type HttpResponse, type ProductId } from './_shared/types';

const PRODUCT_IDS: ProductId[] = ['newyear2027', 'full', 'couple', 'bundle'];

/** Server-side price table, in minor units. The client's number is ignored. */
export const SERVER_PRICES: Record<ProductId, { usdCents: number; krw: number }> = {
  newyear2027: { usdCents: 499, krw: 5900 },
  full: { usdCents: 999, krw: 9900 },
  couple: { usdCents: 799, krw: 7900 },
  bundle: { usdCents: 1299, krw: 12900 },
};

export function isValidCheckoutRequest(body: unknown): body is CheckoutRequest {
  if (typeof body !== 'object' || body === null) return false;
  const b = body as Record<string, unknown>;
  return (
    typeof b.productId === 'string' &&
    (PRODUCT_IDS as string[]).includes(b.productId) &&
    (b.locale === 'ko' || b.locale === 'en') &&
    typeof b.idempotencyKey === 'string' &&
    /^[0-9a-f-]{16,64}$/i.test(b.idempotencyKey)
  );
}

/**
 * @remarks M1: returns 501 so nothing can accidentally take money before the flow is reviewed.
 * Never treat `req.query.paid`, `req.query.success` or any other client value as payment proof.
 */
export async function createCheckout(req: HttpRequest): Promise<HttpResponse> {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed', message: 'Use POST.' });
  // M1 ships no server runtime and no payment provider credentials.
  void (null as unknown as CheckoutResponse);
  return json(501, {
    error: 'not_implemented_in_m1',
    message: 'Payment integration is planned for M3. No payment is taken in M1.',
  });
}
