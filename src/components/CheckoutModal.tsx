import { useEffect, useRef, useState } from 'react';
import { productPrice, type Product } from '../content/products';
import { navigate } from '../router';
import { useApp } from '../state/AppContext';

export function CheckoutModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { t, lang } = useApp();
  const copy = product[lang];
  const [confirmed, setConfirmed] = useState(false);
  const [sent, setSent] = useState(false);
  const [hint, setHint] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { primary: pricePrimary, secondary: priceSecondary } = productPrice(product, lang);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        data-testid="checkout-modal"
      >
        <button
          ref={closeRef}
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label={t.modalClose}
          data-testid="modal-close"
        >
          ×
        </button>

        {!sent ? (
          <>
            <span className="eyebrow">{t.modalEyebrow}</span>
            <h2 id="checkout-title">{copy.name}</h2>
            <p className="modal-sub">{t.modalSub}</p>

            <div className="modal-price">
              <span>{t.modalPriceLabel}</span>
              <strong data-testid="modal-price">{pricePrimary}</strong>
              <em>{priceSecondary}</em>
            </div>

            <ul className="modal-list">
              {copy.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>

            <label className="check-row modal-confirm">
              <input
                type="checkbox"
                data-testid="refund-confirm"
                checked={confirmed}
                onChange={(e) => {
                  setConfirmed(e.target.checked);
                  setHint(false);
                }}
              />
              <span>{t.modalConfirm}</span>
            </label>
            <a className="modal-refund-link" href="#/legal/refund" onClick={onClose}>
              {t.modalRefundLink}
            </a>

            {hint && (
              <p className="form-error" role="alert">
                {t.modalConfirmHint}
              </p>
            )}

            <button
              type="button"
              className="btn btn-primary btn-block"
              data-testid="continue-payment"
              aria-disabled={!confirmed}
              onClick={() => {
                if (!confirmed) {
                  setHint(true);
                  return;
                }
                setSent(true);
              }}
            >
              {t.modalContinue}
            </button>

            <button
              type="button"
              className="btn btn-outline btn-block modal-sample-btn"
              data-testid="modal-sample"
              onClick={() => {
                onClose();
                navigate(`/report/sample/${product.id}`);
              }}
            >
              {t.reportSampleCta}
            </button>
          </>
        ) : (
          <div className="modal-soon" data-testid="coming-soon">
            <span className="soon-mark" aria-hidden="true">
              …
            </span>
            <h2 id="checkout-title">{t.modalComingSoonTitle}</h2>
            <p>{t.modalComingSoonBody}</p>
            <button type="button" className="btn btn-primary btn-block" onClick={onClose}>
              {t.modalClose}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-block modal-sample-btn"
              data-testid="modal-sample"
              onClick={() => {
                onClose();
                navigate(`/report/sample/${product.id}`);
              }}
            >
              {t.reportSampleCta}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
