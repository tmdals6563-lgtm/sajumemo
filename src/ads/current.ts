import { MONETIZATION } from '../monetization/current';

/**
 * Build-time ad settings (see docs/AD_SETUP_GUIDE.md).
 * Empty env values → ads off: no ad script, no external request, slots stay hidden markers.
 */
export const ADS_CONFIG = MONETIZATION.ads;
