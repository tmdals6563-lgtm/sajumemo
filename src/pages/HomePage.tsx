import { BirthForm } from '../components/BirthForm';
import { SealStamp } from '../components/BrandMark';
import { useApp } from '../state/AppContext';

export function HomePage() {
  const { t } = useApp();

  const focusForm = (): void => {
    document.getElementById('birth-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const first = document.getElementById('nickname') as HTMLElement | null;
    first?.focus({ preventScroll: true });
  };

  const [lineOne, lineTwo] = t.heroTitle.split('\n');

  return (
    <main id="main" data-testid="home-page">
      <section className="hero">
        <div className="shell hero-grid">
          <div className="hero-copy">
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
        </div>
      </section>
    </main>
  );
}
