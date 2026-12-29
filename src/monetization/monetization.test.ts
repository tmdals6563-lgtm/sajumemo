import { describe, expect, it } from 'vitest';
import {
  AD_CLIENT_RE,
  AD_SLOT_IDS,
  adScriptUrl,
  adSlotActive,
  adUnitAttributes,
  resolveAdsConfig,
} from '../ads/ads';
import { buildProductionCsp } from '../ads/csp';
import { PRODUCTS } from '../content/products';
import { LEGAL, LEGAL_KEYS } from '../content/legal';
import { UI } from '../i18n/ui';
import { SUPPORTED_LANGS } from '../i18n/lang';
import { buildSampleReport, defaultSamplePayload, partnerSamplePayload } from '../report/sampleReports';
import { PRODUCT_IDS } from '../report/schema';
import {
  AFFILIATE_PLACEMENTS,
  DEFAULT_AFFILIATE_PARTNER,
  DEFAULT_AFFILIATE_URL,
  resolveAffiliateConfig,
  resolveDonateConfig,
} from './monetization';

const PRICE_RE = /\$\s?\d|¥\s?\d|\d[\d,]*\s?원|\bUSD\b|\bJPY\b/;

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectStrings(v, out));
  return out;
}

describe('ads config — off by default, on only with a valid AdSense id', () => {
  it('stays disabled with empty or malformed env values', () => {
    expect(resolveAdsConfig({})).toEqual({ enabled: false, client: '', slots: {} });
    expect(resolveAdsConfig({ VITE_ADSENSE_CLIENT: 'pub-1234567890' }).enabled).toBe(false);
    expect(resolveAdsConfig({ VITE_ADSENSE_CLIENT: 'ca-pub-abc' }).enabled).toBe(false);
    expect(resolveAdsConfig({ VITE_ADSENSE_CLIENT: 'ca-pub-1234567890\n<script>' }).enabled).toBe(false);
    expect(AD_CLIENT_RE.test('ca-pub-1234567890123456')).toBe(true);
  });

  it('keeps only well-formed per-slot unit ids once the client is valid', () => {
    const config = resolveAdsConfig({
      VITE_ADSENSE_CLIENT: 'ca-pub-1234567890123456',
      VITE_ADSENSE_SLOT_RESULT: '1234567890',
      VITE_ADSENSE_SLOT_ORACLE: 'not-a-number',
      VITE_ADSENSE_SLOT_REPORT_MID: '',
      VITE_ADSENSE_SLOT_REPORT_BOTTOM: '9876543210',
    });
    expect(config.enabled).toBe(true);
    expect(config.client).toBe('ca-pub-1234567890123456');
    expect(config.slots).toEqual({ result: '1234567890', 'report-bottom': '9876543210' });
    expect(adSlotActive(config, 'result')).toBe(true);
    expect(adSlotActive(config, 'oracle')).toBe(false);
    expect(adSlotActive(config, 'report-mid')).toBe(false);
    expect(adUnitAttributes(config, 'result')).toEqual({ client: 'ca-pub-1234567890123456', slot: '1234567890' });
    expect(adUnitAttributes(config, 'oracle')).toBeNull();
  });

  it('reports every slot as off while disabled, even if slot ids are present', () => {
    const config = resolveAdsConfig({ VITE_ADSENSE_SLOT_RESULT: '1234567890' });
    for (const id of AD_SLOT_IDS) {
      expect(adSlotActive(config, id)).toBe(false);
      expect(adUnitAttributes(config, id)).toBeNull();
    }
  });

  it('builds the AdSense loader URL from the validated client id', () => {
    expect(adScriptUrl('ca-pub-1234567890123456')).toBe(
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456',
    );
  });
});

describe('production CSP stays strict unless ads or an API are configured', () => {
  it('default (no env): on-device only, no ad origins', () => {
    const csp = buildProductionCsp('', '');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("connect-src 'none'");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("img-src 'self' data: blob:");
    expect(csp).not.toContain('googlesyndication');
    expect(csp).not.toContain('doubleclick');
  });

  it('invalid ad client is ignored like an empty one', () => {
    expect(buildProductionCsp('', 'pub-123')).toBe(buildProductionCsp('', ''));
  });

  it('with an API origin only connect-src widens, still no ad origins', () => {
    const csp = buildProductionCsp('https://sajumemo-api.example.workers.dev', '');
    expect(csp).toContain("connect-src 'self' https://sajumemo-api.example.workers.dev");
    expect(csp).not.toContain('googlesyndication');
    expect(csp).toContain("frame-src 'none'");
  });

  it('with an AdSense client adds the ad hosts to script/img/frame/connect only', () => {
    const csp = buildProductionCsp('', 'ca-pub-1234567890123456');
    expect(csp).toContain("script-src 'self' https://pagead2.googlesyndication.com");
    expect(csp).toContain("frame-src 'self' https://googleads.g.doubleclick.net");
    expect(csp).toContain('https://*.gstatic.com');
    expect(csp).toContain("connect-src 'none' https://pagead2.googlesyndication.com");
    expect(csp).toContain("media-src 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it('with both an API origin and ads, both sets are present', () => {
    const csp = buildProductionCsp('https://sajumemo-api.example.workers.dev', 'ca-pub-1234567890123456');
    expect(csp).toContain("connect-src 'self' https://sajumemo-api.example.workers.dev https://pagead2.googlesyndication.com");
  });
});

describe('support (Buy Me a Coffee / Ko-fi) config', () => {
  it('is unset by default', () => {
    expect(resolveDonateConfig({})).toEqual({ provider: null, handle: '', url: '' });
  });

  it('reads VITE_BUYMEACOFFEE_ID into the Buy Me a Coffee URL', () => {
    expect(resolveDonateConfig({ VITE_BUYMEACOFFEE_ID: 'sajumemo' })).toEqual({
      provider: 'buymeacoffee',
      handle: 'sajumemo',
      url: 'https://www.buymeacoffee.com/sajumemo',
    });
  });

  it('falls back to VITE_KOFI_ID and ignores malformed handles', () => {
    expect(resolveDonateConfig({ VITE_KOFI_ID: 'sajumemo' })).toEqual({
      provider: 'kofi',
      handle: 'sajumemo',
      url: 'https://ko-fi.com/sajumemo',
    });
    expect(resolveDonateConfig({ VITE_BUYMEACOFFEE_ID: 'https://evil.example/x', VITE_KOFI_ID: 'a' }).provider).toBeNull();
  });
});

describe('affiliate slot config', () => {
  it('defaults to the public Coupang Partners link when no env is set', () => {
    expect(DEFAULT_AFFILIATE_URL).toBe('https://link.coupang.com/a/jRT0TreKcK');
    expect(DEFAULT_AFFILIATE_PARTNER).toBe('coupang');
    expect(resolveAffiliateConfig({})).toEqual({
      enabled: true,
      url: 'https://link.coupang.com/a/jRT0TreKcK',
      partner: 'coupang',
    });
    expect(resolveAffiliateConfig({ VITE_AFFILIATE_URL: '  ', VITE_AFFILIATE_PARTNER: '' })).toEqual({
      enabled: true,
      url: 'https://link.coupang.com/a/jRT0TreKcK',
      partner: 'coupang',
    });
  });

  it('lets env override the default link, and accepts off/none to turn the slot off', () => {
    expect(
      resolveAffiliateConfig({ VITE_AFFILIATE_URL: 'https://shop.example/item', VITE_AFFILIATE_PARTNER: 'aliexpress' }),
    ).toEqual({ enabled: true, url: 'https://shop.example/item', partner: 'aliexpress' });
    expect(
      resolveAffiliateConfig({ VITE_AFFILIATE_URL: 'https://shop.example/item', VITE_AFFILIATE_PARTNER: 'unknown' }).partner,
    ).toBe('custom');
    for (const off of ['off', 'none', 'disabled', ' OFF ']) {
      expect(resolveAffiliateConfig({ VITE_AFFILIATE_URL: off }).enabled, off).toBe(false);
    }
  });

  it('fails closed on a malformed env URL', () => {
    expect(resolveAffiliateConfig({ VITE_AFFILIATE_URL: 'http://link.coupang.com/a/abc' }).enabled).toBe(false);
    expect(resolveAffiliateConfig({ VITE_AFFILIATE_URL: 'javascript:alert(1)' }).enabled).toBe(false);
  });

  it('accepts an https partner link and keeps a known partner label', () => {
    expect(
      resolveAffiliateConfig({ VITE_AFFILIATE_URL: 'https://link.coupang.com/a/example', VITE_AFFILIATE_PARTNER: 'coupang' }),
    ).toEqual({ enabled: true, url: 'https://link.coupang.com/a/example', partner: 'coupang' });
    expect(
      resolveAffiliateConfig({ VITE_AFFILIATE_URL: 'https://s.click.aliexpress.com/e/example', VITE_AFFILIATE_PARTNER: 'aliexpress' }),
    ).toEqual({ enabled: true, url: 'https://s.click.aliexpress.com/e/example', partner: 'aliexpress' });
    expect(AFFILIATE_PLACEMENTS).toEqual(['result', 'oracle']);
  });
});

describe('free + ads / support copy — no leftover paid checkout wording', () => {
  const REMOVED_KEYS = [
    'lockedTitle',
    'lockedSub',
    'lockedTag',
    'lockedPreviewNote',
    'lockedCta',
    'pricingTitle',
    'pricingSub',
    'pricingPreview',
    'pricingQuestions',
    'pricingPopular',
    'pricingBest',
    'pricingNote',
    'modalEyebrow',
    'modalSub',
    'modalPriceLabel',
    'modalIncludes',
    'modalConfirm',
    'modalRefundLink',
    'modalContinue',
    'modalConfirmHint',
    'modalComingSoonTitle',
    'modalComingSoonBody',
    'modalClose',
  ];

  it('old pricing / checkout / lock copy keys are gone from all three languages', () => {
    for (const lang of SUPPORTED_LANGS) {
      for (const key of REMOVED_KEYS) {
        expect((UI[lang] as unknown as Record<string, unknown>)[key], `${lang}.${key}`).toBeUndefined();
      }
    }
  });

  it('UI copy carries no price tags and no payment-flow wording', () => {
    for (const lang of SUPPORTED_LANGS) {
      const strings = collectStrings(UI[lang]);
      for (const s of strings) {
        expect(s, `${lang}: ${s}`).not.toMatch(PRICE_RE);
      }
      const joined = strings.join('\n');
      expect(joined).not.toMatch(/결제|구매하기|유료 리포트|Checkout|Continue to payment|Paid readings|Buy now|決済|有料レポート/);
    }
  });

  it('free + ads, support, affiliate and ad label copy exists in ko / en / ja', () => {
    for (const lang of SUPPORTED_LANGS) {
      const t = UI[lang];
      for (const value of [
        t.adLabel,
        t.deepEyebrow,
        t.deepTitle,
        t.deepSub,
        t.deepTag,
        t.deepPreviewNote,
        t.deepCta,
        t.freeEyebrow,
        t.freeTitle,
        t.freeSub,
        t.readingTag,
        t.freeNoteTitle,
        t.freeNote,
        t.homeFreeNote,
        t.supportEyebrow,
        t.supportTitle,
        t.supportBody,
        t.supportCoffee,
        t.supportNote,
        t.supportSoon,
        t.affiliateEyebrow,
        t.affiliateTag,
        t.affiliateTitle,
        t.affiliateBody,
        t.affiliateCta,
        t.affiliateDisclosure,
        t.affiliateDisclosureCoupang,
      ]) {
        expect(value.trim().length, lang).toBeGreaterThan(0);
      }
      expect(t.supportCoffee).toMatch(/커피|coffee|コーヒー/i);
      expect(t.affiliateDisclosure).toMatch(/제휴|affiliate|アフィリエイト/i);
      expect(t.affiliateDisclosureCoupang).toMatch(/Coupang Partners|쿠팡 파트너스/);
    }
    expect(UI.ko.affiliateDisclosureCoupang).toContain(
      '이 포스팅/링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
    );
    expect(UI.ko.affiliateDisclosureCoupang).not.toMatch(/받을 수 있습니다/);
    expect(UI.en.affiliateDisclosureCoupang).not.toMatch(/may receive/);
    expect(UI.ja.affiliateDisclosureCoupang).not.toMatch(/受け取ることがあります/);
    expect(UI.ko.freeNote).toContain('광고');
    expect(UI.en.freeNote).toContain('“Ad”');
    expect(UI.ja.freeNote).toContain('「広告」');
  });

  it('products and sample reports carry no price tags or checkout wording', () => {
    expect(JSON.stringify(PRODUCTS)).not.toMatch(PRICE_RE);
    for (const productId of PRODUCT_IDS) {
      for (const lang of SUPPORTED_LANGS) {
        const report = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), productId, lang);
        const text = collectStrings(report).join('\n');
        expect(text, `${productId}:${lang}`).not.toMatch(PRICE_RE);
        expect(text, `${productId}:${lang}`).not.toMatch(/결제|유료|Checkout|Paid|決済|有料/);
      }
    }
  });

  it('legal docs describe the free + ads (and support) model with no stale M1 wording', () => {
    for (const lang of SUPPORTED_LANGS) {
      for (const key of LEGAL_KEYS) {
        const doc = LEGAL[key][lang];
        const text = collectStrings(doc).join('\n');
        expect(text, `${key}:${lang}`).not.toMatch(PRICE_RE);
        expect(text, `${key}:${lang}`).not.toMatch(/\bM1\b|\bM2\b/);
      }
    }
    expect(JSON.stringify(LEGAL.terms.ko)).toContain('광고와 이용자의 자발적인 후원');
    expect(JSON.stringify(LEGAL.terms.en)).toContain('advertising on the site and voluntary support');
    expect(JSON.stringify(LEGAL.terms.ja)).toContain('広告と、利用者からの任意の応援');
    expect(JSON.stringify(LEGAL.privacy.ko)).toContain('광고를 붙일 때');
    expect(JSON.stringify(LEGAL.privacy.en)).toContain('When ads are switched on');
    expect(JSON.stringify(LEGAL.privacy.ja)).toContain('広告を入れるとき');
    expect(JSON.stringify(LEGAL.refund.ko)).toContain('지금은 결제가 없어요');
    expect(JSON.stringify(LEGAL.refund.en)).toContain('No payments right now');
    expect(JSON.stringify(LEGAL.refund.ja)).toContain('いまは決済がありません');
  });
});
