import { resolveAdsConfig } from '../ads/ads';
import { resolveAffiliateConfig, resolveDonateConfig } from './monetization';

type Env = Record<string, string | undefined>;

const env = import.meta.env as unknown as Env;

/** Build-time settings for ads, reader support and affiliate slots (all optional, off by default). */
export const MONETIZATION = {
  ads: resolveAdsConfig(env),
  donate: resolveDonateConfig(env),
  affiliate: resolveAffiliateConfig(env),
};
