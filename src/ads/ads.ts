/**
 * Ad settings for the free + ads model.
 *
 * No ad network is wired in by default: with no env values the site stays 100 % on-device
 * (CSP `connect-src 'none'`, zero external requests). Adding a valid AdSense client id and
 * per-slot unit ids at build time turns the existing <AdSlot> markers into real ad units.
 * See docs/AD_SETUP_GUIDE.md.
 */

export const AD_SLOT_IDS = ['result', 'oracle', 'report-mid', 'report-bottom'] as const;
export type AdSlotId = (typeof AD_SLOT_IDS)[number];

export interface AdsConfig {
  /** True only when a valid AdSense client id was built in. */
  enabled: boolean;
  client: string;
  slots: Partial<Record<AdSlotId, string>>;
}

/** Google AdSense publisher ids look like `ca-pub-1234567890123456`. */
export const AD_CLIENT_RE = /^ca-pub-\d{10,20}$/;
/** AdSense ad unit (slot) ids are long numbers. */
export const AD_UNIT_RE = /^\d{6,20}$/;
export const AD_SCRIPT_ORIGIN = 'https://pagead2.googlesyndication.com';

const SLOT_ENV_KEYS: Record<AdSlotId, string> = {
  result: 'VITE_ADSENSE_SLOT_RESULT',
  oracle: 'VITE_ADSENSE_SLOT_ORACLE',
  'report-mid': 'VITE_ADSENSE_SLOT_REPORT_MID',
  'report-bottom': 'VITE_ADSENSE_SLOT_REPORT_BOTTOM',
};

/** Reads the build-time env once, keeps only well-formed ids, and stays off on anything else. */
export function resolveAdsConfig(env: Record<string, string | undefined>): AdsConfig {
  const rawClient = (env.VITE_ADSENSE_CLIENT ?? '').trim();
  if (!AD_CLIENT_RE.test(rawClient)) return { enabled: false, client: '', slots: {} };
  const slots: Partial<Record<AdSlotId, string>> = {};
  for (const id of AD_SLOT_IDS) {
    const unit = (env[SLOT_ENV_KEYS[id]] ?? '').trim();
    if (AD_UNIT_RE.test(unit)) slots[id] = unit;
  }
  return { enabled: true, client: rawClient, slots };
}

export function adSlotActive(config: AdsConfig, id: AdSlotId): boolean {
  return config.enabled && Boolean(config.slots[id]);
}

/** Attributes for the `<ins class="adsbygoogle">` unit, or null while the slot is off. */
export function adUnitAttributes(config: AdsConfig, id: AdSlotId): { client: string; slot: string } | null {
  const slot = config.slots[id];
  if (!config.enabled || !slot) return null;
  return { client: config.client, slot };
}

export function adScriptUrl(client: string): string {
  return `${AD_SCRIPT_ORIGIN}/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
}

let scriptPromise: Promise<boolean> | null = null;

/** Loads the AdSense loader once. Only called when a valid client id was built in. */
export function loadAdSenseScript(client: string): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve) => {
    if (document.querySelector('script[data-sajumemo-adsense]')) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.sajumemoAdsense = client;
    script.src = adScriptUrl(client);
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
  return scriptPromise;
}

interface AdSenseWindow extends Window {
  adsbygoogle?: Array<Record<string, unknown>>;
}

/** Asks AdSense to fill the unit that was just rendered. */
export function requestAdFill(): void {
  if (typeof window === 'undefined') return;
  const w = window as AdSenseWindow;
  (w.adsbygoogle = w.adsbygoogle || []).push({});
}
