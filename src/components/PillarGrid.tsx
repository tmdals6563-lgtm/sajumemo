import { ELEMENT_CONTENT } from '../content/elements';
import { TEN_GOD_CONTENT } from '../content/tenGods';
import type { Pillar, PillarKey } from '../engine/types';
import { useApp } from '../state/AppContext';

const KO_LABEL: Record<PillarKey, string> = { year: '년주', month: '월주', day: '일주', hour: '시주' };

export function PillarGrid() {
  const { t, lang, chart } = useApp();
  if (!chart) return null;

  const columns: Array<{ pillar: Pillar | null; key: PillarKey; label: string; sub: string }> = [
    { pillar: chart.pillars.year, key: 'year', label: t.pillarYear, sub: lang === 'en' ? KO_LABEL.year : t.pillarYearEn },
    { pillar: chart.pillars.month, key: 'month', label: t.pillarMonth, sub: lang === 'en' ? KO_LABEL.month : t.pillarMonthEn },
    { pillar: chart.pillars.day, key: 'day', label: t.pillarDay, sub: lang === 'en' ? KO_LABEL.day : t.pillarDayEn },
    { pillar: chart.pillars.hour, key: 'hour', label: t.pillarHour, sub: lang === 'en' ? KO_LABEL.hour : t.pillarHourEn },
  ];

  return (
    <div className="pillar-grid" data-testid="pillar-grid">
      {columns.map(({ pillar, label, sub }) => {
        if (!pillar) {
          return (
            <article key="hour" className="pillar pillar-empty" data-testid="pillar-hour-empty">
              <header className="pillar-head">
                <span className="pillar-label">{label}</span>
                <span className="pillar-sub">{sub}</span>
              </header>
              <div className="pillar-empty-mark" aria-hidden="true">
                ?
              </div>
              <strong className="pillar-empty-title">{t.hourUnknownTitle}</strong>
              <p className="pillar-empty-body">{t.hourUnknownBody}</p>
            </article>
          );
        }

        const isDay = pillar.key === 'day';
        const stemEl = ELEMENT_CONTENT[pillar.stem.element][lang];
        const branchEl = ELEMENT_CONTENT[pillar.branch.element][lang];
        const stemGod = pillar.stemTenGod ? TEN_GOD_CONTENT[pillar.stemTenGod][lang] : null;
        const branchGod = TEN_GOD_CONTENT[pillar.branchTenGod][lang];

        const stemReading = lang === 'ko' ? pillar.stem.ko : lang === 'ja' ? pillar.stem.ja : pillar.stem.roman;
        const branchReading =
          lang === 'ko'
            ? `${pillar.branch.ko} · ${pillar.branch.animalKo}`
            : lang === 'ja'
              ? pillar.branch.animalJa
              : `${pillar.branch.roman} · ${pillar.branch.animalEn}`;

        return (
          <article
            key={pillar.key}
            className={`pillar el-${pillar.stem.element} ${isDay ? 'pillar-day' : ''}`}
            data-testid={`pillar-${pillar.key}`}
          >
            <header className="pillar-head">
              <span className="pillar-label">{label}</span>
              <span className="pillar-sub">{sub}</span>
            </header>

            <div className={`pillar-god ${isDay ? 'pillar-god-day' : ''}`}>
              {isDay ? t.dayMasterTag : `${stemGod?.name ?? ''}`}
            </div>
            <div className="pillar-cluster">
              <span className="pillar-hanja">{pillar.stem.hanja}</span>
              <span className={`el-chip el-chip-${pillar.stem.element}`}>{stemEl.name}</span>
            </div>
            <div className="pillar-reading">{stemReading}</div>

            <div className="pillar-rule" aria-hidden="true" />

            <div className="pillar-cluster">
              <span className="pillar-hanja pillar-hanja-branch">{pillar.branch.hanja}</span>
              <span className={`el-chip el-chip-${pillar.branch.element}`}>{branchEl.name}</span>
            </div>
            <div className="pillar-reading">{branchReading}</div>
            <div className="pillar-god pillar-god-branch">{branchGod.name}</div>
          </article>
        );
      })}
    </div>
  );
}
