import { MONETIZATION } from '../monetization/current';
import type { AffiliatePlacement } from '../monetization/monetization';
import { useApp } from '../state/AppContext';

export interface AffiliateSlotProps {
  placement: AffiliatePlacement;
}

const PARTNER_LABEL: Record<string, string> = {
  coupang: 'Coupang Partners',
  aliexpress: 'AliExpress',
  custom: '',
};

/**
 * Affiliate card ("lucky obang items · traditional goods").
 *
 * - Configured (VITE_AFFILIATE_URL, optional VITE_AFFILIATE_PARTNER): a hanji-style card with
 *   the obang colour stripe, an outbound sponsored link and the mandatory disclosure.
 * - Not configured (default): a hidden marker only — no empty promo box on screen.
 */
export function AffiliateSlot({ placement }: AffiliateSlotProps) {
  const { t } = useApp();
  const affiliate = MONETIZATION.affiliate;

  if (!affiliate.enabled) {
    return (
      <div
        className="affiliate-slot affiliate-slot-off"
        data-affiliate-slot={placement}
        data-affiliate-provider="none"
        data-testid={`affiliate-slot-${placement}`}
        hidden
        aria-hidden="true"
      />
    );
  }

  const partnerName = affiliate.partner === 'coupang' ? '' : (PARTNER_LABEL[affiliate.partner] ?? '');
  const disclosure = affiliate.partner === 'coupang' ? t.affiliateDisclosureCoupang : t.affiliateDisclosure;

  return (
    <section
      className="card affiliate-card"
      data-affiliate-slot={placement}
      data-affiliate-provider={affiliate.partner}
      data-testid={`affiliate-slot-${placement}`}
      aria-labelledby="affiliate-title"
    >
      <span className="affiliate-stripe" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      <div className="affiliate-head">
        <span className="eyebrow">{t.affiliateEyebrow}</span>
        <span className="affiliate-tag">{t.affiliateTag}</span>
      </div>
      <h2 id="affiliate-title">{t.affiliateTitle}</h2>
      <p className="affiliate-body">{t.affiliateBody}</p>
      <p className="affiliate-disclosure" data-testid="affiliate-disclosure">
        {disclosure}
        {partnerName ? ` (${partnerName})` : ''}
      </p>
      <a
        className="btn btn-outline affiliate-link"
        data-testid="affiliate-link"
        href={affiliate.url}
        target="_blank"
        rel="noopener noreferrer sponsored"
      >
        {t.affiliateCta}
        <span aria-hidden="true"> ↗</span>
      </a>
    </section>
  );
}
