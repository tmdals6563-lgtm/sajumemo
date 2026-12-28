import { BirthForm } from '../components/BirthForm';
import { SealStamp } from '../components/BrandMark';
import { BookPlate, HanokEave, HeroInk } from '../components/KoreanDecor';
import { ObanggiIcon, RiceIcon, YutIcon } from '../components/OracleIcons';
import { ORACLE_UI } from '../oracle/oracleCopy';
import { useApp } from '../state/AppContext';

export function HomePage() {
  const { t, lang } = useApp();
  const o = ORACLE_UI[lang];

  const focusForm = (): void => {
    document.getElementById('birth-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const first = document.getElementById('nickname') as HTMLElement | null;
    first?.focus({ preventScroll: true });
  };

  const [lineOne, lineTwo] = t.heroTitle.split('\n');

  return (
    <main id="main" data-testid="home-page">
      <section className="hero">
        <HanokEave />
        <div className="shell hero-grid">
          <div className="hero-copy">
            <HeroInk />
            <BookPlate />
            <div className="hero-eyebrow-row">
              <span className="eyebrow">{t.heroEyebrow}</span>
              <SealStamp size={24} />
            </div>
            <h1 className="hero-title">
              <span>{lineOne}</span>
              <span>{lineTwo}</span>
            </h1>
            <p className="hero-lede">{t.heroLede}</p>
            <ul className="hero-chips">
              {t.heroChips.map((chip) => (
                <li key={chip}>{chip}</li>
              ))}
            </ul>
            <button type="button" className="btn btn-primary hero-cta" data-testid="hero-cta" onClick={focusForm}>
              {t.heroCta}
              <span aria-hidden="true"> ↓</span>
            </button>
            <p className="hero-note">{t.heroNote}</p>
          </div>
          <div className="hero-form">
            <BirthForm />
          </div>
        </div>
      </section>

      <section className="oracle-teaser" aria-labelledby="oracle-teaser-title" data-testid="home-oracles">
        <div className="shell">
          <header className="section-head oracle-teaser-head">
            <span className="eyebrow">{o.homeEyebrow}</span>
            <h2 id="oracle-teaser-title">{o.homeTitle}</h2>
            <p className="section-sub">{o.homeLede}</p>
          </header>
          <ul className="oracle-teaser-list">
            <li>
              <a className="oracle-teaser-card" href="#/oracle/obanggi" data-testid="home-oracle-obanggi">
                <span className="oracle-teaser-glyph" aria-hidden="true">
                  <ObanggiIcon size={30} />
                </span>
                <span className="oracle-teaser-body">
                  <strong>{o.obanggiName}</strong>
                  <span>{o.obanggiTag}</span>
                </span>
                <span className="oracle-teaser-arrow" aria-hidden="true">
                  →
                </span>
              </a>
            </li>
            <li>
              <a className="oracle-teaser-card" href="#/oracle/rice" data-testid="home-oracle-rice">
                <span className="oracle-teaser-glyph" aria-hidden="true">
                  <RiceIcon size={30} />
                </span>
                <span className="oracle-teaser-body">
                  <strong>{o.riceName}</strong>
                  <span>{o.riceTag}</span>
                </span>
                <span className="oracle-teaser-arrow" aria-hidden="true">
                  →
                </span>
              </a>
            </li>
            <li>
              <a className="oracle-teaser-card" href="#/oracle/yut" data-testid="home-oracle-yut">
                <span className="oracle-teaser-glyph" aria-hidden="true">
                  <YutIcon size={30} />
                </span>
                <span className="oracle-teaser-body">
                  <strong>{o.yutName}</strong>
                  <span>{o.yutTag}</span>
                </span>
                <span className="oracle-teaser-arrow" aria-hidden="true">
                  →
                </span>
              </a>
            </li>
          </ul>
          <a className="btn btn-outline btn-small oracle-teaser-all" href="#/oracle" data-testid="home-oracle-all">
            {o.homeAll}
          </a>
        </div>
      </section>

      <section className="what" aria-labelledby="what-title">
        <div className="shell">
          <h2 id="what-title" className="eyebrow what-eyebrow">
            {t.whatTitle}
          </h2>
          <ol className="what-list">
            {t.whatItems.map((item, i) => (
              <li key={item.title} className="what-item">
                <span className="what-num" aria-hidden="true">
                  0{i + 1}
                </span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </li>
            ))}
          </ol>
          <p className="home-free-note" data-testid="home-free-note">
            {t.homeFreeNote}
          </p>
        </div>
      </section>
    </main>
  );
}
