/**
 * SajuMemo server API — shared types (M1 stubs, no secrets, no runtime).
 *
 * These contracts are the server side of docs/SECURITY_ARCHITECTURE.md.
 * M1 ships the static site only (100% on-device). M2 adds `POST /api/reports`,
 * M3 adds `POST /api/checkout`, `GET /api/entitlements` and the provider webhook.
 *
 * Rule: a client query parameter such as `?paid=true` is NEVER read as proof of payment.
 * Entitlement is only granted by a verified payment webhook and only checked server-side.
 */

export type ProductId = 'newyear2027' | 'full' | 'couple' | 'bundle';

export type OrderStatus = 'pending' | 'paid' | 'refunded' | 'failed';

export type PaymentProvider = 'polar' | 'lemonsqueezy';

export interface Order {
  id: string; // server-generated UUID (never taken from the client)
  productId: ProductId;
  provider: PaymentProvider;
  providerCheckoutId: string | null;
  providerOrderId: string | null;
  status: OrderStatus;
  amountCents: number;
  currency: 'USD' | 'KRW';
  createdAt: string; // ISO-8601
  paidAt: string | null;
  /** Hash of the buyer email if one is held; the raw email never leaves the provider config. */
  buyerRef: string | null;
}

/**
 * An entitlement is the server's record that an order is paid and the report may be generated.
 * The browser receives only an opaque, short-lived access token — never the order status itself.
 */
export interface Entitlement {
  orderId: string;
  productId: ProductId;
  status: 'active' | 'used' | 'revoked';
  /** Number of report generations allowed (1 per order) and how many have been used. */
  generationQuota: number;
  generationsUsed: number;
  createdAt: string;
}

/** Request body for POST /api/checkout — the price is decided by the server's product table. */
export interface CheckoutRequest {
  productId: ProductId;
  /** UI language for the hosted checkout page. */
  locale: 'ko' | 'en';
  /** Client-generated idempotency key (UUID) to make retries safe. */
  idempotencyKey: string;
}

export interface CheckoutResponse {
  checkoutUrl: string;
  orderId: string;
}

/** Minimal HTTP shapes so the stubs type-check without DOM or Node globals. */
export interface HttpRequest {
  method: string;
  path: string;
  headers: Record<string, string | undefined>;
  /** Raw request body exactly as received (needed for HMAC verification). */
  rawBody: string;
  query: Record<string, string | undefined>;
  /** Verified session/token identity, when present. Never a `paid` flag from the query string. */
  auth?: { subject: string; entitlementToken?: string };
}

export interface HttpResponse {
  status: number;
  headers?: Record<string, string>;
  body: unknown;
}

export interface ApiErrorBody {
  error: string;
  message: string;
  requestId?: string;
}

export function json(status: number, body: unknown): HttpResponse {
  return { status, headers: { 'content-type': 'application/json; charset=utf-8' }, body };
}
