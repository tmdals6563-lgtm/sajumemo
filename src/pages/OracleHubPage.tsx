import { SealStamp } from '../components/BrandMark';
import { useOracleTitle } from '../components/oracle/OracleShared';
import { ObanggiIcon, RiceIcon, YutIcon } from '../components/OracleIcons';
import { ORACLE_UI } from '../oracle/oracleCopy';
import { useApp } from '../state/AppContext';

export function OracleHubPage() {
  const { lang } = useApp();
  const o = ORACLE_UI[lang];
  useOracleTitle(o.hubEyebrow.replace(/\s·\s.*$/, ''));

  const items = [
    {
      id: 'obanggi',
      no: '01',
      href: '#/oracle/obanggi',
      icon: <ObanggiIcon size={46} />,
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
      icon: <RiceIcon size={46} />,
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
      icon: <YutIcon size={46} />,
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
              <span className="oracle-card-stripe" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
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
