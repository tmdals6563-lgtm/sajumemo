import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AdSlot } from '../components/AdSlot';
import { AffiliateSlot } from '../components/AffiliateSlot';
import { SealStamp } from '../components/BrandMark';
import { SupportCard } from '../components/SupportCard';
import { OracleCta, OracleShareCard, OracleTopBar, useOracleTitle } from '../components/oracle/OracleShared';
import { ORACLE_UI } from '../oracle/oracleCopy';
import type { OracleCard } from '../oracle/oracleShareCard';
import {
  getYutGua,
  gradeLabel,
  rollYutSticks,
  yutCodeOf,
  yutResultLabel,
  yutThrowFromSticks,
  type YutResultKey,
  type YutValue,
} from '../oracle/yutData';
import { format, useApp } from '../state/AppContext';

interface ThrowRecord {
  sticks: boolean[];
  result: YutResultKey;
  value: YutValue;
}

const NEUTRAL_STICKS = [true, false, true, false];

function makeThrow(): ThrowRecord {
  const info = yutThrowFromSticks(rollYutSticks());
  return { sticks: info.sticks, result: info.key, value: info.value };
}

export function YutPage() {
  const { lang } = useApp();
  const o = ORACLE_UI[lang];
  useOracleTitle(o.yutTitle);

  const [throws, setThrows] = useState<ThrowRecord[]>([]);
  const [rolling, setRolling] = useState(false);
  const [last, setLast] = useState<ThrowRecord | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    },
    [],
  );

  const clearTimers = (): void => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const rollOnce = (): void => {
    if (rolling || throws.length >= 3) return;
    const rec = makeThrow();
    clearTimers();
    setRolling(true);
    setLast(null);
    timers.current.push(
      window.setTimeout(() => {
        setThrows((prev) => [...prev, rec].slice(0, 3));
        setLast(rec);
        setRolling(false);
      }, 850),
    );
  };

  const rollAll = (): void => {
    if (rolling) return;
    clearTimers();
    const recs = [makeThrow(), makeThrow(), makeThrow()];
    setThrows([]);
    setLast(null);
    setRolling(true);
    recs.forEach((rec, i) => {
      timers.current.push(
        window.setTimeout(
          () => {
            setThrows(recs.slice(0, i + 1));
            setLast(rec);
            if (i === recs.length - 1) setRolling(false);
          },
          650 + i * 420,
        ),
      );
    });
  };

  const reset = (): void => {
    clearTimers();
    setThrows([]);
    setLast(null);
    setRolling(false);
  };

  const complete = throws.length === 3 && !rolling;
  const code = complete ? yutCodeOf(throws.map((x) => x.value)) : null;
  const gua = code ? getYutGua(code) : null;
  const card = useMemo<OracleCard | null>(
    () => (code && gua ? { kind: 'yut', code } : null),
    [code, gua],
  );

  const displaySticks: Array<boolean | null> = rolling
    ? last?.sticks ?? NEUTRAL_STICKS
    : last
      ? last.sticks
      : [null, null, null, null];

  return (
    <main className="shell oracle-main" id="main" data-testid="oracle-yut-page">
      <OracleTopBar />

      <header className="result-head oracle-head">
        <div className="result-head-copy">
          <div className="hero-eyebrow-row">
            <span className="eyebrow">{o.yutEyebrow}</span>
            <SealStamp size={22} />
          </div>
          <h1 className="result-title" data-testid="oracle-title">
            {o.yutTitle}
          </h1>
          <p className="section-sub oracle-lede">{o.yutLede}</p>
        </div>
      </header>

      <section className="oracle-stage-card" aria-label={o.yutTitle}>
        <p className="oracle-stage-hint">{o.yutStageHint}</p>

        <div className={`yut-stage ${rolling ? 'is-rolling' : ''}`} data-testid="yut-stage" data-rolling={rolling ? 'true' : 'false'}>
          <div className="yut-sticks" aria-hidden="true">
            {displaySticks.map((flat, i) => (
              <span
                key={i}
                className={`yut-stick ${flat === null ? 'is-neutral' : flat ? 'is-flat' : 'is-round'} ${rolling ? 'is-rolling' : ''}`}
                data-testid={`yut-stick-${i}`}
                data-flat={flat === null ? '' : flat ? '1' : '0'}
                style={{ '--k': i } as CSSProperties}
              >
                <span className="yut-stick-face" />
              </span>
            ))}
          </div>
          <p className="yut-last" data-testid="yut-last-result" aria-live="polite">
            {rolling
              ? o.yutThrowing
              : last
                ? `${o.yutResultLine} — ${yutResultLabel(last.result, lang)} · ${last.value}`
                : '\u00A0'}
          </p>
        </div>

        <ol className="yut-slots" data-testid="yut-slots">
          {[0, 1, 2].map((i) => {
            const rec = throws[i];
            const label = i === 0 ? o.yutSlot1 : i === 1 ? o.yutSlot2 : o.yutSlot3;
            return (
              <li key={i} className={`yut-slot ${rec ? 'is-filled' : 'is-empty'}`} data-testid={`yut-slot-${i + 1}`}>
                <span className="yut-slot-label">{label}</span>
                {rec ? (
                  <strong className="yut-slot-value" data-testid={`yut-slot-value-${i + 1}`}>
                    {yutResultLabel(rec.result, lang)} · {rec.value}
                  </strong>
                ) : (
                  <span className="yut-slot-empty">{o.yutSlotEmpty}</span>
                )}
              </li>
            );
          })}
        </ol>

        {!complete && (
          <div className="oracle-stage-actions">
            <button
              type="button"
              className="btn btn-primary oracle-main-btn"
              data-testid="yut-throw"
              onClick={rollOnce}
              disabled={rolling}
              aria-live="polite"
            >
              {rolling ? o.yutThrowing : format(o.yutThrow, { n: throws.length + 1 })}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              data-testid="yut-throw-all"
              onClick={rollAll}
              disabled={rolling}
            >
              {o.yutThrowAll}
            </button>
          </div>
        )}
      </section>

      {complete && gua && code && card && (
        <section className="oracle-result" data-testid="yut-result" aria-live="polite">
          <header className="oracle-result-head">
            <div className="yut-code" data-testid="yut-code" aria-label={`${o.yutCodeLabel} ${code}`}>
              {code.split('').map((d, i) => (
                <span key={i} className="yut-code-digit">
                  {d}
                </span>
              ))}
            </div>
            <div className="oracle-result-titles">
              <span className="eyebrow">
                {o.yutCodeLabel} · {code}
              </span>
              <h2 data-testid="yut-name">{gua.name[lang]}</h2>
              <p className="oracle-result-sub">
                <span className="yut-hanja">{gua.hanja}</span>
                <span className="oracle-result-dot" aria-hidden="true">
                  ·
                </span>
                <span className="oracle-chip oracle-chip-grade" data-testid="yut-grade">
                  {o.yutGradeLabel} {gradeLabel(gua.grade, lang)}
                </span>
              </p>
            </div>
          </header>

          <p className="oracle-oneline" data-testid="yut-oneline">
            {gua.copy[lang].oneLine}
          </p>
          <p className="oracle-body" data-testid="yut-body">
            {gua.copy[lang].body}
          </p>

          <div className="oracle-action" data-testid="yut-advice">
            <span className="oracle-action-label">{o.yutAdviceLabel}</span>
            <p>{gua.copy[lang].advice}</p>
          </div>

          <div className="oracle-actions">
            <button type="button" className="btn btn-outline" data-testid="yut-again" onClick={reset}>
              {o.throwAgain}
            </button>
            <a className="btn btn-ghost" href="#/oracle">
              {o.otherOracles}
            </a>
          </div>

          <OracleShareCard card={card} />
          <SupportCard variant="inline" />
        </section>
      )}

      {complete && <AdSlot id="oracle" />}
      {complete && <AffiliateSlot placement="oracle" />}
      <OracleCta />
      <p className="fine-print oracle-disclaimer">{o.disclaimer}</p>
    </main>
  );
}
