import { ELEMENT_CONTENT } from '../content/elements';
import { TEN_GOD_CONTENT } from '../content/tenGods';
import type { Pillar } from '../engine/types';
import { useApp } from '../state/AppContext';

export function PillarGrid() {
  const { t, lang, chart } = useApp();
  if (!chart) return null;

  const columns: Array<{ pillar: Pillar | null; ko: string; en: string }> = [
    { pillar: chart.pillars.year, ko: t.pillarYear, en: t.pillarYearEn },
    { pillar: chart.pillars.month, ko: t.pillarMonth, en: t.pillarMonthEn },
    { pillar: chart.pillars.day, ko: t.pillarDay, en: t.pillarDayEn },
    { pillar: chart.pillars.hour, ko: t.pillarHour, en: t.pillarHourEn },
  ];

  return (
    <div className="pillar-grid" data-testid="pillar-grid">
      {columns.map(({ pillar, ko, en }) => {
        if (!pillar) {
          return (
            <article key="hour" className="pillar pillar-empty" data-testid="pillar-hour-empty">
              <header className="pillar-head">
                <span className="pillar-label">{lang === 'ko' ? ko : en}</span>
                <span className="pillar-sub">{lang === 'ko' ? en : ko}</span>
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

        return (
          <article
            key={pillar.key}
            className={`pillar el-${pillar.stem.element} ${isDay ? 'pillar-day' : ''}`}
            data-testid={`pillar-${pillar.key}`}
          >
            <header className="pillar-head">
              <span className="pillar-label">{lang === 'ko' ? ko : en}</span>
              <span className="pillar-sub">{lang === 'ko' ? en : ko}</span>
            </header>

            <div className={`pillar-god ${isDay ? 'pillar-god-day' : ''}`}>
              {isDay ? t.dayMasterTag : `${stemGod?.name ?? ''}`}
            </div>
            <div className="pillar-cluster">
              <span className="pillar-hanja">{pillar.stem.hanja}</span>
              <span className={`el-chip el-chip-${pillar.stem.element}`}>{stemEl.name}</span>
            </div>
            <div className="pillar-reading">{lang === 'ko' ? pillar.stem.ko : pillar.stem.roman}</div>

            <div className="pillar-rule" aria-hidden="true" />

            <div className="pillar-cluster">
              <span className="pillar-hanja pillar-hanja-branch">{pillar.branch.hanja}</span>
              <span className={`el-chip el-chip-${pillar.branch.element}`}>{branchEl.name}</span>
            </div>
            <div className="pillar-reading">
              {lang === 'ko'
                ? `${pillar.branch.ko} · ${pillar.branch.animalKo}`
                : `${pillar.branch.roman} · ${pillar.branch.animalEn}`}
            </div>
            <div className="pillar-god pillar-god-branch">{branchGod.name}</div>
          </article>
        );
      })}
    </div>
  );
}
