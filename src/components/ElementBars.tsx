import { ELEMENT_CONTENT } from '../content/elements';
import type { ElementKey } from '../engine/types';
import { useApp } from '../state/AppContext';

const ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export function ElementBars() {
  const { t, lang, chart } = useApp();
  if (!chart) return null;
  const { elements } = chart;
  const nameOf = (e: ElementKey): string => ELEMENT_CONTENT[e][lang].name;
  const joinWord = lang === 'ko' ? ', ' : lang === 'ja' ? '・' : ' & ';
  const strongestNames = elements.strongest.map(nameOf).join(joinWord);
  const missingNames = elements.missing.map(nameOf).join(joinWord);
  const balanced =
    elements.missing.length === 0 && elements.strongest.every((e) => elements.ratios[e] <= 0.3);
  const total = elements.total;

  return (
    <div className="elements" data-testid="elements">
      <div
        className="elements-stack"
        role="img"
        aria-label={ORDER.map((e) => `${nameOf(e)} ${elements.counts[e]}`).join(lang === 'ja' ? '、' : ', ')}
      >
        {ORDER.map((e) =>
          elements.counts[e] > 0 ? (
            <span
              key={e}
              className={`stack-seg bg-el-${e}`}
              style={{ width: `${(elements.counts[e] / total) * 100}%` }}
            />
          ) : null,
        )}
      </div>

      <ul className="element-rows">
        {ORDER.map((e) => {
          const copy = ELEMENT_CONTENT[e][lang];
          const ratio = elements.ratios[e];
          return (
            <li key={e} className={`element-row el-${e}`} data-testid={`element-${e}`}>
              <span className="el-glyph" aria-hidden="true">
                {copy.hanja}
              </span>
              <span className="el-name">
                <strong>{copy.name}</strong>
                <small>{copy.theme}</small>
              </span>
              <span className="el-bar" aria-hidden="true">
                <span className="el-bar-fill" style={{ width: `${Math.max(ratio * 100, ratio > 0 ? 4 : 0)}%` }} />
              </span>
              <span className="el-count">
                {elements.counts[e]}/{total}
              </span>
              <span className="el-pct">{Math.round(ratio * 100)}%</span>
            </li>
          );
        })}
      </ul>

      <div className="element-notes">
        <p>
          <strong>
            {t.strongestLabel} · {strongestNames}
          </strong>
          <span>{ELEMENT_CONTENT[elements.strongest[0]][lang].strong}</span>
        </p>
        {elements.missing.length > 0 ? (
          <p>
            <strong>
              {t.missingLabel} · {missingNames}
            </strong>
            <span>{ELEMENT_CONTENT[elements.missing[0]][lang].absent}</span>
          </p>
        ) : (
          <p>
            <strong>{t.missingLabel}</strong>
            <span>{t.noMissing}</span>
          </p>
        )}
        {balanced && <p className="element-balanced">{t.balancedLine}</p>}
      </div>

      <p className="fine-print">{chart.hasHour ? t.elementNote : t.elementNoteNoHour}</p>
    </div>
  );
}
