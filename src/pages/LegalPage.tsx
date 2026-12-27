import { LEGAL, LEGAL_KEYS, type LegalKey } from '../content/legal';
import { useApp } from '../state/AppContext';

export function LegalPage({ legalKey }: { legalKey: LegalKey }) {
  const { t, lang } = useApp();
  const doc = LEGAL[legalKey][lang];

  return (
    <main className="shell legal-main" id="main" data-testid={`legal-${legalKey}`}>
      <a className="back-link" href="#/" data-testid="legal-back">
        {t.legalBack}
      </a>

      <nav className="legal-tabs" aria-label={t.footerLegal}>
        {LEGAL_KEYS.map((key) => (
          <a
            key={key}
            href={`#/legal/${key}`}
            className={`legal-tab ${key === legalKey ? 'is-active' : ''}`}
            aria-current={key === legalKey ? 'page' : undefined}
          >
            {LEGAL[key][lang].title}
          </a>
        ))}
      </nav>

      <article className="legal-doc">
        <span className="eyebrow">{t.footerLegal}</span>
        <h1>{doc.title}</h1>
        <p className="legal-updated">
          {t.legalUpdated}: {doc.updated}
        </p>
        <p className="legal-intro">{doc.intro}</p>

        {doc.sections.map((section) => (
          <section key={section.heading} className="legal-section">
            <h2>{section.heading}</h2>
            {section.paragraphs?.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            {section.bullets && (
              <ul>
                {section.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </main>
  );
}
