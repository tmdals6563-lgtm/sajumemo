import { AdSlot } from '../components/AdSlot';
import { AffiliateSlot } from '../components/AffiliateSlot';
import { SealStamp } from '../components/BrandMark';
import { CalculationDetails } from '../components/CalculationDetails';
import { DeepPreview } from '../components/DeepPreview';
import { ElementBars } from '../components/ElementBars';
import { EnergyCard } from '../components/EnergyCard';
import { PillarGrid } from '../components/PillarGrid';
import { ReadingSection } from '../components/ReadingSection';
import { SupportCard } from '../components/SupportCard';
import { TenGodsList } from '../components/TenGodsList';
import { DAY_MASTER_CONTENT } from '../content/dayMasters';
import { DAY_PILLAR_CONTENT } from '../content/dayPillars';
import { ELEMENT_CONTENT } from '../content/elements';
import { termName } from '../content/terms';
import { pillarJaReading } from '../engine/core';
import type { Lang } from '../engine/types';
import { navigate } from '../router';
import { format, useApp } from '../state/AppContext';

const p2 = (n: number): string => String(n).padStart(2, '0');
const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function dateLong(year: number, month: number, day: number, lang: Lang): string {
  if (lang === 'ko') return `${year}년 ${month}월 ${day}일`;
  if (lang === 'ja') return `${year}年${month}月${day}日`;
  return `${EN_MONTHS[month - 1]} ${day}, ${year}`;
}

export function ResultPage() {
  const { t, lang, chart, setChart } = useApp();

  if (!chart) {
    return (
      <main className="shell page-empty" id="main" data-testid="result-empty">
        <span className="eyebrow">{t.resultEyebrow}</span>
        <h1>{t.emptyTitle}</h1>
        <p>{t.emptyBody}</p>
        <a className="btn btn-primary" href="#/" data-testid="empty-cta">
          {t.emptyCta}
        </a>
      </main>
    );
  }

  const dm = chart.dayMaster;
  const dmCopy = DAY_MASTER_CONTENT[dm.ko][lang];
  const dp = chart.dayPillar;
  const dpCopy = DAY_PILLAR_CONTENT[dp.hangul][lang];
  const dmEl = ELEMENT_CONTENT[dm.element][lang];
  const city = chart.city;
  const input = chart.input;

  const enteredIsLunar = chart.calendarUsed === 'lunar';
  const enteredDate = enteredIsLunar
    ? { ...chart.lunarDate }
    : { ...chart.solarDate, isLeapMonth: false };
  const convertedDate = enteredIsLunar
    ? { ...chart.solarDate }
    : { ...chart.lunarDate };
  const leapMark = (isLeap: boolean): string =>
    isLeap ? (lang === 'ko' ? ' (윤달)' : lang === 'ja' ? '（閏月）' : ' (leap month)') : '';

  const title = chart.nickname ? format(t.resultTitleNamed, { name: chart.nickname }) : t.resultTitle;
  const polarityLabel = dm.yinYang === 'yang' ? t.luckYang : t.luckYin;

  const ref = chart.luck.referenceTerm;
  const refDate =
    lang === 'ko'
      ? `${ref.year}. ${ref.month}. ${ref.day}. ${p2(ref.hour)}:${p2(ref.minute)} KST`
      : lang === 'ja'
        ? `${ref.year}年${ref.month}月${ref.day}日 ${p2(ref.hour)}:${p2(ref.minute)} KST`
        : `${EN_MONTHS[ref.month - 1]} ${ref.day}, ${ref.year} · ${p2(ref.hour)}:${p2(ref.minute)} KST`;
  const refTermName = termName(ref.ko, lang);
  const startAgeText =
    chart.luck.startAgeMonthsRemainder === 0
      ? format(t.luckStartValueExact, { years: chart.luck.startAgeYears })
      : format(t.luckStartValue, {
          years: chart.luck.startAgeYears,
          months: chart.luck.startAgeMonthsRemainder,
        });

  const startOver = (): void => {
    setChart(null);
    navigate('/');
    window.scrollTo(0, 0);
  };

  return (
    <main className="shell result-main" id="main" data-testid="result-page">
      <header className="result-head">
        <div className="result-head-copy">
          <div className="hero-eyebrow-row">
            <span className="eyebrow">{t.resultEyebrow}</span>
            <SealStamp size={22} />
          </div>
          <h1 className="result-title" data-testid="result-title">
            {title}
          </h1>
          <div className="result-meta" data-testid="result-meta">
            <span className="meta-chip">
              <b>{enteredIsLunar ? t.lunarShort : t.solarShort}</b>{' '}
              {dateLong(enteredDate.year, enteredDate.month, enteredDate.day, lang)}
              {leapMark(enteredDate.isLeapMonth)}
            </span>
            <span className="meta-chip meta-chip-quiet">
              {enteredIsLunar ? t.solarShort : t.lunarShort}{' '}
              {dateLong(convertedDate.year, convertedDate.month, convertedDate.day, lang)}
              {leapMark(chart.lunarDate.isLeapMonth)}
            </span>
            <span className="meta-chip meta-chip-quiet">
              {input.timeKnown ? `${p2(input.hour)}:${p2(input.minute)}` : t.timeUnknownShort}
            </span>
            <span className="meta-chip meta-chip-quiet">
              {lang === 'ko' ? city.ko : lang === 'ja' ? city.ja : city.en}
            </span>
          </div>
          <p className="calc-standard">
            <span className="calc-standard-dot" aria-hidden="true" />
            {t.calcStandard}
          </p>
        </div>
        <div className="result-actions">
          <a className="btn btn-ghost btn-small" href="#/" data-testid="edit-details">
            {t.editDetails}
          </a>
          <button type="button" className="btn btn-ghost btn-small" data-testid="start-over" onClick={startOver}>
            {t.startOver}
          </button>
        </div>
      </header>

      <AdSlot id="result" />

      <section className="section" aria-labelledby="h-pillars">
        <header className="section-head">
          <span className="eyebrow">{t.sectionPillars}</span>
          <h2 id="h-pillars">{t.sectionPillarsSub}</h2>
        </header>
        <PillarGrid />
        <CalculationDetails />
      </section>

      <section className="section" aria-labelledby="h-daymaster">
        <header className="section-head">
          <span className="eyebrow">{t.sectionDayMaster}</span>
          <h2 id="h-daymaster">{t.sectionDayMasterSub}</h2>
        </header>
        <div className="dm-grid card" data-testid="daymaster">
          <div className="dm-seal" aria-hidden="true">
            <span className="dm-seal-glyph">{dm.hanja}</span>
            <span className="dm-seal-cap">{t.dayMasterTag}</span>
          </div>
          <div className="dm-body">
            <p className="dm-kicker">
              {format(t.dmElementLine, { polarity: polarityLabel, element: dmEl.name, hanja: dmEl.hanja })}
            </p>
            <h3 className="dm-title">{dmCopy.title}</h3>
            <p className="dm-epithet">{dmCopy.epithet}</p>
            {dmCopy.body.map((para, i) => (
              <p key={i} className="dm-para">
                {para}
              </p>
            ))}
            <ul className="keyword-row" aria-label="keywords">
              {dmCopy.keywords.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
            <div className="dm-lists">
              <div className="dm-list dm-list-strength">
                <h4>{t.dmStrengths}</h4>
                <ul>
                  {dmCopy.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="dm-list dm-list-watch">
                <h4>{t.dmWatch}</h4>
                <ul>
                  {dmCopy.watch.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="h-elements">
        <header className="section-head">
          <span className="eyebrow">{t.sectionElements}</span>
          <h2 id="h-elements">{t.sectionElementsSub}</h2>
        </header>
        <div className="card">
          <ElementBars />
        </div>
      </section>

      <section className="section" aria-labelledby="h-tengods">
        <header className="section-head">
          <span className="eyebrow">{t.sectionTenGods}</span>
          <h2 id="h-tengods">{t.sectionTenGodsSub}</h2>
        </header>
        <div className="card">
          <TenGodsList />
        </div>
      </section>

      <section className="section" aria-labelledby="h-daypillar">
        <header className="section-head">
          <span className="eyebrow">{t.sectionDayPillar}</span>
          <h2 id="h-daypillar">{t.sectionDayPillarSub}</h2>
        </header>
        <div className="card daypillar-card" data-testid="daypillar">
          <div className="daypillar-glyphs" aria-hidden="true">
            <span>{dp.stem.hanja}</span>
            <span>{dp.branch.hanja}</span>
          </div>
          <div className="daypillar-body">
            <p className="daypillar-kicker">
              {lang === 'ko'
                ? `${dp.hangul}일주`
                : lang === 'ja'
                  ? `${dp.hanja}日柱 · ${pillarJaReading(dp.hangul)}`
                  : `${dp.roman} · ${dp.hangul} day pillar`}
            </p>
            <h3>{dpCopy.name}</h3>
            <p>{dpCopy.line}</p>
            <p className="fine-print">{t.dayPillarNote}</p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="h-luck">
        <header className="section-head">
          <span className="eyebrow">{t.sectionLuck}</span>
          <h2 id="h-luck">{t.sectionLuckSub}</h2>
        </header>
        <div className="luck-grid" data-testid="luck">
          <div className="card luck-main">
            <span className="luck-label">{t.luckDirectionLabel}</span>
            <strong className="luck-direction" data-testid="luck-direction">
              {chart.luck.direction === 'forward' ? t.luckForward : t.luckBackward}
            </strong>
            <span className="luck-label">{t.luckStartLabel}</span>
            <strong className="luck-age" data-testid="luck-start-age">
              {startAgeText}
            </strong>
            <p className="luck-note">
              {format(t.luckDirectionNote, {
                polarity: chart.pillars.year.stem.yinYang === 'yang' ? t.luckYang : t.luckYin,
              })}
            </p>
          </div>
          <div className="card luck-side">
            <p className="luck-ref">
              {format(t.luckReference, {
                side: ref.side === 'next' ? t.luckReferenceNext : t.luckReferencePrev,
                term: refTermName,
                date: refDate,
              })}
            </p>
            {chart.luck.noonAssumed && <p className="fine-print">{t.luckNoonNote}</p>}
            <span className="luck-label">{t.luckCyclesLabel}</span>
            <ol className="cycle-list">
              {chart.luck.cycles.map((c) => (
                <li key={c.pillarHangul}>
                  <span className="cycle-hanja">{c.pillarHanja}</span>
                  <span className="cycle-hangul">
                    {lang === 'ko' ? c.pillarHangul : lang === 'ja' ? pillarJaReading(c.pillarHangul) : c.pillarRoman}
                  </span>
                  <span className="cycle-age">
                    {format(t.luckCycleAges, { start: c.startAge, end: c.endAge })}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="h-card">
        <header className="section-head">
          <span className="eyebrow">{t.sectionCard}</span>
          <h2 id="h-card">{t.sectionCardSub}</h2>
        </header>
        <EnergyCard />
        <p className="privacy-line" data-testid="privacy-line">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" fill="none" stroke="currentColor" strokeWidth="1.7" />
          </svg>
          <span>{t.privacyResultLine}</span>
        </p>
      </section>

      <section className="section deep-section" aria-labelledby="h-deep">
        <header className="section-head">
          <span className="eyebrow">{t.deepEyebrow}</span>
          <h2 id="h-deep">{t.deepTitle}</h2>
          <p className="section-sub">{t.deepSub}</p>
        </header>
        <DeepPreview />
      </section>

      <ReadingSection />

      <SupportCard />

      <AffiliateSlot placement="result" />
    </main>
  );
}
