import { useState } from 'react';
import { PRODUCTS, productPrice, type Product } from '../content/products';
import { navigate } from '../router';
import { useApp } from '../state/AppContext';
import { CheckoutModal } from './CheckoutModal';

export function PricingSection() {
  const { t, lang } = useApp();
  const [selected, setSelected] = useState<Product | null>(null);

  return (
    <section id="pricing" className="section pricing-section" data-testid="pricing-section">
      <header className="section-head">
        <span className="eyebrow">{t.pricingTitle}</span>
        <h2>{t.pricingSub}</h2>
      </header>

      <div className="pricing-grid">
        {PRODUCTS.map((product) => {
          const copy = product[lang];
          const { primary, secondary } = productPrice(product, lang);
          const featured = product.badge === 'popular';
          return (
            <article
              key={product.id}
              className={`card product-card ${featured ? 'product-featured' : ''}`}
              data-testid={`product-${product.id}`}
            >
              <div className="product-top">
                <h3>{copy.name}</h3>
                {product.badge && (
                  <span className={`badge ${product.badge === 'best' ? 'badge-best' : ''}`}>
                    {product.badge === 'popular' ? t.pricingPopular : t.pricingBest}
                  </span>
                )}
              </div>
              <p className="product-tagline">{copy.tagline}</p>
              <div className="product-price">
                <strong>{primary}</strong>
                <span>{secondary}</span>
              </div>
              <ul className="product-features">
                {copy.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <div className="product-actions">
                <button
                  type="button"
                  className={`btn ${featured ? 'btn-primary' : 'btn-outline'} btn-block`}
                  data-testid={`buy-${product.id}`}
                  onClick={() => setSelected(product)}
                >
                  {t.pricingPreview}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-block product-sample-btn"
                  data-testid={`sample-${product.id}`}
                  onClick={() => navigate(`/report/sample/${product.id}`)}
                >
                  {t.reportSampleCta}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <p className="fine-print center">{t.pricingNote}</p>

      {selected && <CheckoutModal product={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
