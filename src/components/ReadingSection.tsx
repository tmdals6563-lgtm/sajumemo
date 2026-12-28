import { PRODUCTS } from '../content/products';
import { navigate } from '../router';
import { useApp } from '../state/AppContext';

/**
 * Free + ads model section (replaces the old price grid and checkout modal).
 *
 * Four reading types are listed with what each one covers, but there is no price and no
 * "buy" flow: every card opens the on-device sample report, and the live AI reading is
 * marked as still being prepared.
 */
export function ReadingSection() {
  const { t, lang } = useApp();

  return (
    <section id="readings" className="section readings-section" data-testid="readings-section" aria-labelledby="h-free">
      <header className="section-head">
        <span className="eyebrow">{t.freeEyebrow}</span>
        <h2 id="h-free">{t.freeTitle}</h2>
        <p className="section-sub">{t.freeSub}</p>
      </header>

      <div className="readings-grid">
        {PRODUCTS.map((product) => {
          const copy = product[lang];
          return (
            <article key={product.id} className="card reading-card" data-testid={`reading-${product.id}`}>
              <span className="lattice-band" aria-hidden="true" />
              <div className="reading-top">
                <h3>{copy.name}</h3>
                <span className="reading-badge">{t.readingTag}</span>
              </div>
              <p className="reading-tagline">{copy.tagline}</p>
              <ul className="reading-features">
                {copy.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <div className="reading-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-block"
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

      <div className="card free-note" data-testid="free-ad-note">
        <div className="free-note-mark" aria-hidden="true">
          <span>無</span>
        </div>
        <div className="free-note-copy">
          <h3>{t.freeNoteTitle}</h3>
          <p>{t.freeNote}</p>
        </div>
      </div>
    </section>
  );
}
