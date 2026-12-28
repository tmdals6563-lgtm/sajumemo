import { MONETIZATION } from '../monetization/current';
import { useApp } from '../state/AppContext';

export interface SupportCardProps {
  /** `inline` keeps the card compact inside the oracle result / share area. */
  variant?: 'card' | 'inline';
}

/**
 * "Buy me a coffee" support card (Buy Me a Coffee / Ko-fi).
 *
 * Configured with VITE_BUYMEACOFFEE_ID (or VITE_KOFI_ID): the button opens the support page
 * in a new tab. Not configured yet: the card still explains how support works, with the
 * button disabled and an honest "link is on its way" note — never a made-up link.
 */
export function SupportCard({ variant = 'card' }: SupportCardProps) {
  const { t } = useApp();
  const donate = MONETIZATION.donate;
  const configured = donate.provider !== null && donate.url !== '';

  return (
    <section className={`card support-card support-card-${variant}`} data-testid="support-card" aria-labelledby="support-title">
      <div className="support-copy">
        <span className="eyebrow">{t.supportEyebrow}</span>
        <h2 id="support-title">{t.supportTitle}</h2>
        <p>{t.supportBody}</p>
      </div>
      <div className="support-actions">
        {configured ? (
          <a
            className="btn btn-primary support-btn"
            data-testid="support-coffee"
            data-donate-provider={donate.provider}
            href={donate.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.supportCoffee}
            <span aria-hidden="true"> ↗</span>
          </a>
        ) : (
          <button
            type="button"
            className="btn btn-outline support-btn"
            data-testid="support-coffee"
            data-donate-provider="none"
            disabled
            aria-disabled="true"
          >
            {t.supportCoffee}
          </button>
        )}
        <p className="fine-print support-note">{configured ? t.supportNote : t.supportSoon}</p>
      </div>
    </section>
  );
}
