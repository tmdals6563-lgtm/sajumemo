import { useEffect, useMemo, useRef, useState } from 'react';
import { AdSlot } from '../components/AdSlot';
import { AffiliateSlot } from '../components/AffiliateSlot';
import { SealStamp } from '../components/BrandMark';
import { SupportCard } from '../components/SupportCard';
import { OracleCta, OracleShareCard, OracleTopBar, useOracleTitle } from '../components/oracle/OracleShared';
import { ORACLE_UI } from '../oracle/oracleCopy';
import { readRice, rollRiceCount, scatterRice } from '../oracle/rice';
import type { OracleCard } from '../oracle/oracleShareCard';
import { useApp } from '../state/AppContext';

type Phase = 'idle' | 'scattering' | 'done';

/** Decorative grains of the centre pile — deliberately NOT .rice-grain and never counted. */
const PILE_GRAINS = Array.from({ length: 24 }, (_, i) => {
  const a = i * 2.399963;
  const r = 2.5 + (((i * 5) % 11) / 11) * 13;
  return { left: 50 + Math.cos(a) * r, top: 50 + Math.sin(a) * r, rot: (i * 47) % 360 };
});

export function RicePage() {
  const { lang } = useApp();
  const o = ORACLE_UI[lang];
  useOracleTitle(o.riceTitle);

  const [question, setQuestion] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [count, setCount] = useState<number | null>(null);
  const [seed, setSeed] = useState(1);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    },
    [],
  );

  const scatter = (): void => {
    if (phase === 'scattering') return;
    const next = rollRiceCount();
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setCount(null);
    setPhase('scattering');
    timers.current.push(
      window.setTimeout(() => {
        setSeed((s) => s + 1);
        setCount(next);
        setPhase('done');
      }, 620),
    );
  };

  const grains = useMemo(() => (phase === 'done' && count != null ? scatterRice(count, seed) : []), [phase, count, seed]);
  const reading = useMemo(() => (count != null ? readRice(count, lang) : null), [count, lang]);
  const card = useMemo<OracleCard | null>(
    () => (phase === 'done' && count != null ? { kind: 'rice', count } : null),
    [phase, count],
  );
  const asked = question.trim();

  return (
    <main className="shell oracle-main" id="main" data-testid="oracle-rice-page">
      <OracleTopBar />

      <header className="result-head oracle-head">
        <div className="result-head-copy">
          <div className="hero-eyebrow-row">
            <span className="eyebrow">{o.riceEyebrow}</span>
            <SealStamp size={22} />
          </div>
          <h1 className="result-title" data-testid="oracle-title">
            {o.riceTitle}
          </h1>
          <p className="section-sub oracle-lede">{o.riceLede}</p>
        </div>
      </header>

      <section className="rice-question-card" aria-labelledby="rice-q-label">
        <label id="rice-q-label" className="field-label" htmlFor="rice-question-input">
          {o.riceQuestionLabel}
        </label>
        <input
          id="rice-question-input"
          type="text"
          className="text-input"
          data-testid="rice-question-input"
          value={question}
          maxLength={80}
          autoComplete="off"
          placeholder={o.riceQuestionPlaceholder}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <div className="rice-quick" role="group" aria-label={o.riceQuickLabel}>
          <span className="rice-quick-label">{o.riceQuickLabel}</span>
          {o.riceQuickQuestions.map((q, i) => (
            <button
              key={q}
              type="button"
              className="oracle-chip oracle-chip-button"
              data-testid={`rice-chip-${i}`}
              onClick={() => setQuestion(q)}
            >
              {q}
            </button>
          ))}
        </div>
        <p className="fine-print">{o.riceQuestionNote}</p>
      </section>

      <section className="oracle-stage-card" aria-label={o.riceTitle}>
        <p className="oracle-stage-hint">{o.riceStageHint}</p>
        <div className={`rice-stage is-${phase}`} data-testid="rice-stage" data-phase={phase} data-count={count ?? ''}>
          <div className="rice-bowl" aria-hidden="true">
            <div className="rice-pile">
              {PILE_GRAINS.map((g, i) => (
                <span
                  key={i}
                  className="rice-pile-grain"
                  style={{ left: `${g.left}%`, top: `${g.top}%`, transform: `translate(-50%, -50%) rotate(${g.rot}deg)` }}
                />
              ))}
            </div>
          </div>
          {phase === 'done' &&
            grains.map((g, i) => (
              <span
                key={`${seed}-${i}`}
                className="rice-grain"
                data-testid="rice-grain"
                aria-hidden="true"
                style={{
                  left: `${g.x}%`,
                  top: `${g.y}%`,
                  transform: `translate(-50%, -50%) rotate(${g.rot}deg) scale(${g.scale})`,
                  animationDelay: `${Math.min(360, i * 14)}ms`,
                }}
              />
            ))}
        </div>

        {phase !== 'done' && (
          <div className="oracle-stage-actions">
            <button
              type="button"
              className="btn btn-primary oracle-main-btn"
              data-testid="rice-scatter"
              onClick={scatter}
              disabled={phase === 'scattering'}
              aria-live="polite"
            >
              {phase === 'scattering' ? o.riceScattering : o.riceScatter}
            </button>
          </div>
        )}
      </section>

      {phase === 'done' && count != null && reading && card && (
        <section className="oracle-result" data-testid="rice-result" aria-live="polite">
          <header className="rice-result-head">
            <div className="rice-count-block">
              <span className="eyebrow">{o.riceCountLabel}</span>
              <p className="rice-count-line">
                <strong data-testid="rice-count">{count}</strong>
                <span>{o.riceCountUnit}</span>
              </p>
            </div>
            <div className="rice-badges">
              <span className="oracle-chip oracle-chip-parity" data-testid="rice-parity">
                {reading.parity === 'yang' ? o.riceToneYang : o.riceToneYin}
              </span>
              <span className="oracle-chip" data-testid="rice-odd-even">
                {reading.parity === 'yang' ? o.riceParityOdd : o.riceParityEven}
              </span>
              <span className="oracle-chip oracle-chip-quiet" data-testid="rice-range">
                {reading.range.span[lang]} · {reading.range.label[lang]}
              </span>
            </div>
          </header>

          {asked && (
            <p className="rice-asked" data-testid="rice-question-echo">
              <span>{o.riceAskedLabel}</span> “{asked}”
            </p>
          )}

          <h2 className="oracle-result-title" data-testid="rice-title">
            {reading.copy.title}
          </h2>
          <p className="oracle-body" data-testid="rice-meaning">
            {reading.copy.meaning}
          </p>

          <div className="oracle-action" data-testid="rice-action">
            <span className="oracle-action-label">{o.riceActionLabel}</span>
            <p>{reading.copy.action}</p>
          </div>

          <div className="oracle-actions">
            <button type="button" className="btn btn-outline" data-testid="rice-again" onClick={scatter}>
              {o.scatterAgain}
            </button>
            <a className="btn btn-ghost" href="#/oracle">
              {o.otherOracles}
            </a>
          </div>

          <OracleShareCard card={card} />
          <SupportCard variant="inline" />
        </section>
      )}

      {phase === 'done' && <AdSlot id="oracle" />}
      {phase === 'done' && <AffiliateSlot placement="oracle" />}
      <OracleCta />
      <p className="fine-print oracle-disclaimer">{o.disclaimer}</p>
    </main>
  );
}
