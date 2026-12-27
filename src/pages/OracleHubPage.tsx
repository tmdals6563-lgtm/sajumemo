import { SealStamp } from '../components/BrandMark';
import { useOracleTitle } from '../components/oracle/OracleShared';
import { ORACLE_UI } from '../oracle/oracleCopy';
import { useApp } from '../state/AppContext';

function FlagIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" focusable="false">
      <path d="M8 4v26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 6.5c5-2 8 2 13 0s6-1 8 .5v11c-2-1.5-4-2.5-8-.5s-8-2-13 0Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12.5 15.5c2.5-1 4.5.4 7-.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function BowlIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" focusable="false">
      <path d="M4 16h26c0 7-5.5 12-13 12S4 23 4 16Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M11 28h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="12" cy="10" rx="2.4" ry="1.1" transform="rotate(-24 12 10)" fill="currentColor" />
      <ellipse cx="18" cy="7.5" rx="2.4" ry="1.1" transform="rotate(18 18 7.5)" fill="currentColor" />
      <ellipse cx="23.5" cy="11" rx="2.4" ry="1.1" transform="rotate(-12 23.5 11)" fill="currentColor" />
    </svg>
  );
}

function YutIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" focusable="false">
      <rect x="4" y="6" width="7" height="22" rx="3.5" transform="rotate(-18 7.5 17)" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <rect x="12.5" y="5" width="7" height="22" rx="3.5" transform="rotate(6 16 16)" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <rect x="20" y="7" width="7" height="22" rx="3.5" transform="rotate(-8 23.5 18)" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M28.5 6.5 31 4M29 10h2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function OracleHubPage() {
  const { lang } = useApp();
  const o = ORACLE_UI[lang];
  useOracleTitle(o.hubEyebrow.replace(/\s·\s.*$/, ''));

  const items = [
    {
      id: 'obanggi',
      no: '01',
      href: '#/oracle/obanggi',
      icon: <FlagIcon />,
      name: o.obanggiName,
      tag: o.obanggiTag,
      desc: o.obanggiDesc,
      meta: o.obanggiMeta,
      cta: o.obanggiCta,
    },
    {
      id: 'rice',
      no: '02',
      href: '#/oracle/rice',
      icon: <BowlIcon />,
      name: o.riceName,
      tag: o.riceTag,
      desc: o.riceDesc,
      meta: o.riceMeta,
      cta: o.riceCta,
    },
    {
      id: 'yut',
      no: '03',
      href: '#/oracle/yut',
      icon: <YutIcon />,
      name: o.yutName,
      tag: o.yutTag,
      desc: o.yutDesc,
      meta: o.yutMeta,
      cta: o.yutCta,
    },
  ];

  return (
    <main className="shell oracle-main" id="main" data-testid="oracle-hub-page">
      <div className="oracle-topbar">
        <a className="back-link" href="#/">
          {lang === 'ko' ? '← 처음으로' : lang === 'ja' ? '← ホーム' : '← Home'}
        </a>
      </div>

      <header className="result-head oracle-head">
        <div className="result-head-copy">
          <div className="hero-eyebrow-row">
            <span className="eyebrow">{o.hubEyebrow}</span>
            <SealStamp size={22} />
          </div>
          <h1 className="result-title oracle-hub-title" data-testid="oracle-hub-title">
            {o.hubTitle}
          </h1>
          <p className="section-sub oracle-lede">{o.hubLede}</p>
        </div>
      </header>

      <ul className="oracle-hub-grid">
        {items.map((item) => (
          <li key={item.id}>
            <a
              className={`oracle-card oracle-card-${item.id}`}
              href={item.href}
              data-testid={`oracle-card-${item.id}`}
              data-oracle={item.id}
            >
              <span className="oracle-card-top">
                <span className="oracle-card-num">{item.no}</span>
                <span className="oracle-card-icon">{item.icon}</span>
              </span>
              <h2>{item.name}</h2>
              <p className="oracle-card-tag">{item.tag}</p>
              <p className="oracle-card-desc">{item.desc}</p>
              <span className="oracle-card-foot">
                <span className="oracle-card-meta">{item.meta}</span>
                <span className="oracle-card-cta">
                  {item.cta} <span aria-hidden="true">→</span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <p className="privacy-line oracle-privacy" data-testid="oracle-hub-note">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" fill="none" stroke="currentColor" strokeWidth="1.7" />
        </svg>
        <span>{o.hubNote}</span>
      </p>
      <p className="fine-print oracle-disclaimer">{o.hubDisclaimer}</p>
    </main>
  );
}
