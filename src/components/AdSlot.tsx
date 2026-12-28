import { useEffect, useRef } from 'react';
import { adUnitAttributes, loadAdSenseScript, requestAdFill, type AdSlotId } from '../ads/ads';
import { ADS_CONFIG } from '../ads/current';
import { useApp } from '../state/AppContext';

export interface AdSlotProps {
  id: AdSlotId;
  className?: string;
}

/**
 * One reserved ad position.
 *
 * - No ad network configured (default): renders a hidden marker carrying `data-ad-slot`, so the
 *   placement stays in the DOM for QA and future wiring while nothing shows on screen and no
 *   request leaves the page.
 * - `VITE_ADSENSE_CLIENT` + the slot's unit id built in: renders a labelled AdSense unit.
 */
export function AdSlot({ id, className = '' }: AdSlotProps) {
  const { t } = useApp();
  const unit = adUnitAttributes(ADS_CONFIG, id);
  const pushed = useRef(false);

  useEffect(() => {
    if (!unit || pushed.current) return;
    pushed.current = true;
    void loadAdSenseScript(unit.client).then((loaded) => {
      if (loaded) requestAdFill();
    });
  }, [unit]);

  if (!unit) {
    return (
      <div
        className={`ad-slot ad-slot-off ${className}`.trim()}
        data-ad-slot={id}
        data-ad-provider="none"
        data-testid={`ad-slot-${id}`}
        hidden
        aria-hidden="true"
      />
    );
  }

  return (
    <aside
      className={`ad-slot ${className}`.trim()}
      data-ad-slot={id}
      data-ad-provider="adsense"
      data-testid={`ad-slot-${id}`}
      aria-label={t.adLabel}
    >
      <span className="ad-slot-label">{t.adLabel}</span>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={unit.client}
        data-ad-slot={unit.slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
