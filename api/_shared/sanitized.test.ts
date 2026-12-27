import { describe, expect, it } from 'vitest';
import { calculateChart } from '../../src/engine/chart';
import { buildSanitizedChartPayload } from '../../src/engine/payload';
import type { BirthInput } from '../../src/engine/types';
import { isValidCheckoutRequest, SERVER_PRICES } from '../checkout';
import { verifyPolarSignature } from '../webhooks/polar';
import { assertSanitizedChartPayload, PayloadRejectedError } from './sanitized';

const baseInput: BirthInput = {
  nickname: '승민',
  calendar: 'solar',
  isLeapMonth: false,
  year: 1998,
  month: 1,
  day: 23,
  cityId: 'seoul',
  timeKnown: true,
  hour: 10,
  minute: 30,
  gender: 'female',
};

function validPayload(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(buildSanitizedChartPayload(calculateChart(baseInput)))) as Record<string, unknown>;
}

describe('assertSanitizedChartPayload (server gate for M2 AI input)', () => {
  it('accepts the client builder output for 4-pillar and 3-pillar charts', () => {
    expect(() => assertSanitizedChartPayload(validPayload())).not.toThrow();
    const three = buildSanitizedChartPayload(calculateChart({ ...baseInput, timeKnown: false }));
    expect(() => assertSanitizedChartPayload(three)).not.toThrow();
  });

  it('rejects a payload carrying a nickname, email, raw birth date or city', () => {
    const withNickname = { ...validPayload(), nickname: '승민' };
    expect(() => assertSanitizedChartPayload(withNickname)).toThrow(PayloadRejectedError);

    const withEmail = { ...validPayload(), email: 'a@b.c' };
    expect(() => assertSanitizedChartPayload(withEmail)).toThrow(PayloadRejectedError);

    const withDate = validPayload();
    (withDate.dayMaster as Record<string, unknown>).birthDate = '1998-01-23';
    expect(() => assertSanitizedChartPayload(withDate)).toThrow(PayloadRejectedError);

    const withCity = validPayload();
    (withCity.pillars as Array<Record<string, unknown>>)[0].city = 'Seoul';
    expect(() => assertSanitizedChartPayload(withCity)).toThrow(PayloadRejectedError);
  });

  it('rejects structurally wrong payloads', () => {
    const wrongCount = validPayload();
    (wrongCount.pillars as unknown[]).pop();
    expect(() => assertSanitizedChartPayload(wrongCount)).toThrow(PayloadRejectedError);

    const wrongTotal = validPayload();
    (wrongTotal.elements as Record<string, unknown>).total = 9;
    expect(() => assertSanitizedChartPayload(wrongTotal)).toThrow(PayloadRejectedError);

    const wrongSchema = { ...validPayload(), schemaVersion: 'sajumemo.chart.v2' };
    expect(() => assertSanitizedChartPayload(wrongSchema)).toThrow(PayloadRejectedError);

    expect(() => assertSanitizedChartPayload(null)).toThrow(PayloadRejectedError);
    expect(() => assertSanitizedChartPayload('text')).toThrow(PayloadRejectedError);
  });
});

describe('checkout validation & server price table', () => {
  it('validates the checkout request shape', () => {
    expect(isValidCheckoutRequest({ productId: 'full', locale: 'ko', idempotencyKey: '3f1c2a9e-8c2e-4e70-9a11-1f2e3d4c5b6a' })).toBe(true);
    expect(isValidCheckoutRequest({ productId: 'free', locale: 'ko', idempotencyKey: '3f1c2a9e-8c2e-4e70-9a11-1f2e3d4c5b6a' })).toBe(false);
    expect(isValidCheckoutRequest({ productId: 'full', locale: 'fr', idempotencyKey: '3f1c2a9e-8c2e-4e70-9a11-1f2e3d4c5b6a' })).toBe(false);
    expect(isValidCheckoutRequest({ productId: 'full', locale: 'en', idempotencyKey: 'x' })).toBe(false);
    expect(isValidCheckoutRequest(null)).toBe(false);
  });

  it('keeps prices server-side and matches the UI prices', () => {
    expect(SERVER_PRICES.newyear2027).toEqual({ usdCents: 499, krw: 5900 });
    expect(SERVER_PRICES.full).toEqual({ usdCents: 999, krw: 9900 });
    expect(SERVER_PRICES.couple).toEqual({ usdCents: 799, krw: 7900 });
    expect(SERVER_PRICES.bundle).toEqual({ usdCents: 1299, krw: 12900 });
  });
});

describe('verifyPolarSignature (HMAC webhook gate)', () => {
  const secret = 'test-webhook-secret';

  async function sign(body: string, t: number, key = secret): Promise<string> {
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(key),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const mac = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(`${t}.${body}`));
    const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
    return `t=${t},v1=${hex}`;
  }

  it('accepts a correctly signed, fresh payload', async () => {
    const body = JSON.stringify({ type: 'order.paid', data: { orderId: 'abc' } });
    const now = 1_800_000_000;
    expect(await verifyPolarSignature(body, await sign(body, now), secret, now + 10)).toBe(true);
  });

  it('rejects tampered bodies, wrong secrets, stale timestamps and missing headers', async () => {
    const body = JSON.stringify({ type: 'order.paid', data: { orderId: 'abc' } });
    const now = 1_800_000_000;
    const header = await sign(body, now);
    expect(await verifyPolarSignature(`${body} `, header, secret, now)).toBe(false);
    expect(await verifyPolarSignature(body, await sign(body, now, 'other-secret'), secret, now)).toBe(false);
    expect(await verifyPolarSignature(body, header, secret, now + 301)).toBe(false);
    expect(await verifyPolarSignature(body, undefined, secret, now)).toBe(false);
    expect(await verifyPolarSignature(body, 'garbage', secret, now)).toBe(false);
    expect(await verifyPolarSignature(body, header, '', now)).toBe(false);
  });
});
