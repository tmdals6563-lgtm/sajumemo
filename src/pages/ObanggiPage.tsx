import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AdSlot } from '../components/AdSlot';
import { AffiliateSlot } from '../components/AffiliateSlot';
import { SealStamp } from '../components/BrandMark';
import { SupportCard } from '../components/SupportCard';
import { OracleCta, OracleShareCard, OracleTopBar, useOracleTitle } from '../components/oracle/OracleShared';
import { OBANGGI, OBANGGI_ORDER, rollObanggi, shuffleFlags, type ObanggiId } from '../oracle/obanggi';
import { ORACLE_UI } from '../oracle/oracleCopy';
import type { OracleCard } from '../oracle/oracleShareCard';
import { useApp } from '../state/AppContext';

type Phase = 'idle' | 'shuffling' | 'done';

export function ObanggiPage() {
  const { lang } = useApp();
  const o = ORACLE_UI[lang];
  useOracleTitle(o.obanggiTitle);

  const [phase, setPhase] = useState<Phase>('idle');
  const [picked, setPicked] = useState<ObanggiId | null>(null);
  const [order, setOrder] = useState<ObanggiId[]>(OBANGGI_ORDER);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    },
    [],
  );

  const draw = (): void => {
    if (phase === 'shuffling') return;
    const result = rollObanggi();
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setPicked(null);
    setPhase('shuffling');
    for (let tick = 1; tick <= 7; tick += 1) {
      timers.current.push(
        window.setTimeout(() => {
          setOrder(shuffleFlags(OBANGGI_ORDER));
        }, tick * 110),
      );
    }
    timers.current.push(
      window.setTimeout(() => {
        const rest = shuffleFlags(OBANGGI_ORDER.filter((id) => id !== result));
        setOrder([rest[0], rest[1], result, rest[2], rest[3]]);
        setPicked(result);
        setPhase('done');
      }, 900),
    );
  };

  const card = useMemo<OracleCard | null>(
    () => (picked ? { kind: 'obanggi', color: picked } : null),
    [picked],
  );

  const flag = picked ? OBANGGI[picked] : null;
  const copy = flag ? flag.copy[lang] : null;

  return (
    <main className="shell oracle-main" id="main" data-testid="oracle-obanggi-page">
      <OracleTopBar />

      <header className="result-head oracle-head">
        <div className="result-head-copy">
          <div className="hero-eyebrow-row">
            <span className="eyebrow">{o.obanggiEyebrow}</span>
            <SealStamp size={22} />
          </div>
          <h1 className="result-title" data-testid="oracle-title">
            {o.obanggiTitle}
          </h1>
          <p className="section-sub oracle-lede">{o.obanggiLede}</p>
        </div>
      </header>

      <section className="oracle-stage-card" aria-label={o.obanggiTitle}>
        <p className="oracle-stage-hint">{o.obanggiStageHint}</p>
        <div
          className={`obanggi-stage is-${phase}`}
          data-testid="obanggi-stage"
          data-phase={phase}
          aria-hidden="true"
        >
          <div className="obanggi-bundle">
            {order.map((id, i) => {
              const f = OBANGGI[id];
              const state = phase === 'done' ? (picked === id ? 'picked' : 'aside') : 'bundle';
              return (
                <div
                  key={id}
                  className={`obanggi-flag obanggi-flag-${id} is-${state}`}
                  style={{ '--i': i, '--cloth': f.cloth, '--ink': f.ink } as CSSProperties}
                  data-testid={`obanggi-flag-${id}`}
                  data-picked={picked === id ? 'true' : 'false'}
                >
                  <span className="obanggi-flag-roll">
                    <span className="obanggi-flag-cloth" />
                    <span className="obanggi-flag-tie" />
                    <span className="obanggi-flag-hanja">{f.hanja}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {phase !== 'done' && (
          <div className="oracle-stage-actions">
            <button
              type="button"
              className="btn btn-primary oracle-main-btn"
              data-testid="obanggi-draw"
              onClick={draw}
              disabled={phase === 'shuffling'}
              aria-live="polite"
            >
              {phase === 'shuffling' ? o.obanggiShuffling : o.obanggiDraw}
            </button>
          </div>
        )}
      </section>

      {picked && flag && copy && card && (
        <section className="oracle-result" data-testid="obanggi-result" aria-live="polite">
          <header className="oracle-result-head">
            <div className={`obanggi-medallion obanggi-medallion-${picked}`} aria-hidden="true">
              <span>{flag.hanja}</span>
            </div>
            <div className="oracle-result-titles">
              <span className="eyebrow">{o.obanggiPicked}</span>
              <h2 data-testid="obanggi-name">{copy.name}</h2>
              <p className="oracle-result-sub">
                <span data-testid="obanggi-direction">{copy.direction}</span> ·{' '}
                <span data-testid="obanggi-element">{copy.element}</span>
              </p>
            </div>
          </header>

          <p className="oracle-body" data-testid="obanggi-body">
            {copy.body}
          </p>

          <dl className="oracle-facts">
            <div className="oracle-fact">
              <dt>{o.obanggiKeyword}</dt>
              <dd data-testid="obanggi-keyword">{copy.keyword}</dd>
            </div>
            <div className="oracle-fact">
              <dt>{o.obanggiEnergy}</dt>
              <dd data-testid="obanggi-energy">{copy.energy}</dd>
            </div>
            <div className="oracle-fact oracle-fact-wide">
              <dt>{o.obanggiAdvice}</dt>
              <dd data-testid="obanggi-advice">{copy.advice}</dd>
            </div>
            <div className="oracle-fact oracle-fact-wide">
              <dt>{o.obanggiCaution}</dt>
              <dd data-testid="obanggi-caution">{copy.caution}</dd>
            </div>
          </dl>

          <div className="oracle-action" data-testid="obanggi-action">
            <span className="oracle-action-label">{o.obanggiAction}</span>
            <p>{copy.action}</p>
          </div>

          <div className="oracle-actions">
            <button type="button" className="btn btn-outline" data-testid="obanggi-again" onClick={draw}>
              {o.pickAgain}
            </button>
            <a className="btn btn-ghost" href="#/oracle">
              {o.otherOracles}
            </a>
          </div>

          <OracleShareCard card={card} />
          <SupportCard variant="inline" />
        </section>
      )}

      {picked && <AdSlot id="oracle" />}
      {picked && <AffiliateSlot placement="oracle" />}
      <OracleCta />
      <p className="fine-print oracle-disclaimer">{o.disclaimer}</p>
    </main>
  );
}
