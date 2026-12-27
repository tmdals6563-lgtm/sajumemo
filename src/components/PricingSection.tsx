import { useState } from 'react';
import { PRODUCTS, formatKRW, formatUSD, type Product } from '../content/products';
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
          const primary = lang === 'ko' ? formatKRW(product.priceKRW) : formatUSD(product.priceUSD);
          const secondary = lang === 'ko' ? formatUSD(product.priceUSD) : formatKRW(product.priceKRW);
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
              <button
                type="button"
                className={`btn ${featured ? 'btn-primary' : 'btn-outline'} btn-block`}
                data-testid={`buy-${product.id}`}
                onClick={() => setSelected(product)}
              >
                {t.pricingPreview}
              </button>
            </article>
          );
        })}
      </div>

      <p className="fine-print center">{t.pricingNote}</p>

      {selected && <CheckoutModal product={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
