import { Fragment } from 'react';
import { AdSlot } from './AdSlot';
import { SealStamp } from './BrandMark';
import { EvidenceBadge } from './EvidenceBadge';
import { ELEMENT_CONTENT } from '../content/elements';
import { TEN_GOD_CONTENT } from '../content/tenGods';
import { branchFromKo, stemFromKo } from '../engine/core';
import type { SanitizedChartPayload } from '../engine/payload';
import type { Lang, PillarKey } from '../engine/types';
import { format, useApp } from '../state/AppContext';
import type { EvidenceTag, ReportContent } from '../report/schema';

export interface ReportViewerProps {
  content: ReportContent;
  chart: SanitizedChartPayload | null;
  partnerChart?: SanitizedChartPayload | null;
  lang: Lang;
  productName: string;
}

function PillarStrip({ chart, lang, label }: { chart: SanitizedChartPayload; lang: Lang; label?: string }) {
  const { t } = useApp();
  const labelOf = (key: PillarKey): string =>
    key === 'year' ? t.pillarYear : key === 'month' ? t.pillarMonth : key === 'day' ? t.pillarDay : t.pillarHour;
  return (
    <div className="report-pillar-block">
      {label && <span className="report-pillar-caption">{label}</span>}
      <div className="report-pillars">
        {chart.pillars.map((p) => (
          <div key={p.key} className={`report-pillar ${p.key === 'day' ? 'report-pillar-day' : ''}`}>
            <span className="report-pillar-label">{labelOf(p.key)}</span>
            <strong className="report-pillar-glyph">
              {lang === 'ko'
                ? `${p.stem}${p.branch}`
                : `${stemFromKo(p.stem).hanja}${branchFromKo(p.branch).hanja}`}
            </strong>
            <span className="report-pillar-god">{TEN_GOD_CONTENT[p.branchTenGod][lang].name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReportViewer({ content, chart, partnerChart, lang, productName }: ReportViewerProps) {
  const { t } = useApp();
  const dmEl = chart ? ELEMENT_CONTENT[chart.dayMaster.element][lang] : null;
  const hasPartner = Boolean(chart && partnerChart);
  const midAfter = Math.floor((content.sections.length - 1) / 2);

  return (
    <>
      <header className="report-head">
        <div className="report-head-copy">
          <div className="hero-eyebrow-row">
            <span className="eyebrow">
              {productName} · {t.reportEyebrow}
            </span>
            <SealStamp size={24} />
          </div>
          <h1 className="report-title" data-testid="report-title">
            {content.title}
          </h1>
          <p className="report-oneline" data-testid="report-oneline">
            {content.oneLine}
          </p>
          {chart && dmEl && (
            <div className="result-meta">
              <span className="meta-chip">
                <b>{chart.dayMaster.hanja}</b>{' '}
                {lang === 'ko'
                  ? `${chart.dayMaster.ko} · ${dmEl.name}`
                  : lang === 'ja'
                    ? `日干 · ${dmEl.name}`
                    : `${chart.dayMaster.roman} · ${dmEl.name}`}
              </span>
              <span className="meta-chip meta-chip-quiet">
                {format(t.dmElementLine, {
                  polarity: chart.dayMaster.yinYang === 'yang' ? t.luckYang : t.luckYin,
                  element: dmEl.name,
                  hanja: dmEl.hanja,
                })}
              </span>
              <span className="meta-chip meta-chip-quiet">{content.keywords[0]}</span>
            </div>
          )}
        </div>
      </header>

      <section className="card report-summary" aria-labelledby="report-summary-title" data-testid="report-summary">
        <span className="eyebrow" id="report-summary-title">
          {t.reportSummaryLabel}
        </span>
        <p className="report-summary-text">{content.summary}</p>
        <ul className="keyword-row" aria-label={t.reportKeywords}>
          {content.keywords.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </section>

      {chart && (
        <section className="card report-chart" aria-label={t.reportChartLabel} data-testid="report-chart">
          <span className="eyebrow">{t.reportChartLabel}</span>
          <PillarStrip chart={chart} lang={lang} />
          {hasPartner && partnerChart && <PillarStrip chart={partnerChart} lang={lang} />}
          <p className="report-chart-hint">{t.reportChartHint}</p>
          <div className="report-elements">
            {(Object.keys(chart.elements.counts) as Array<keyof typeof chart.elements.counts>).map((el) => (
              <span key={el} className={`report-el-chip el-${el}`}>
                <b>{ELEMENT_CONTENT[el][lang].hanja}</b> {ELEMENT_CONTENT[el][lang].name} {chart.elements.counts[el]}
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="report-sections">
        {content.sections.map((section, i) => (
          <Fragment key={section.id}>
          <article
            className="card report-section"
            data-testid="report-section"
            data-section-id={section.id}
          >
            <header className="report-section-head">
              <span className="report-section-num" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h2>{section.title}</h2>
              <div className="evidence-row" aria-label={t.reportEvidenceLabel}>
                {section.evidence.map((tag: EvidenceTag) => (
                  <EvidenceBadge key={tag} tag={tag} lang={lang} />
                ))}
              </div>
            </header>
            <div className="report-section-body">
              {section.paragraphs.map((para, j) => (
                <p key={j} className="report-para">
                  {para}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="report-bullets">
                  {section.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          </article>
          {i === midAfter && <AdSlot id="report-mid" />}
          </Fragment>
        ))}
      </div>

      <div className="report-points">
        <section className="card report-point-card report-point-strength" data-testid="report-strengths">
          <h2>{t.reportStrengths}</h2>
          <ul>
            {content.strengths.map((p) => (
              <li key={p.text}>
                <span className="report-point-text">{p.text}</span>
                <span className="evidence-row">
                  {p.evidence.map((tag) => (
                    <EvidenceBadge key={tag} tag={tag} lang={lang} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card report-point-card report-point-caution" data-testid="report-cautions">
          <h2>{t.reportCautions}</h2>
          <ul>
            {content.cautions.map((p) => (
              <li key={p.text}>
                <span className="report-point-text">{p.text}</span>
                <span className="evidence-row">
                  {p.evidence.map((tag) => (
                    <EvidenceBadge key={tag} tag={tag} lang={lang} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <AdSlot id="report-bottom" />

      <p className="fine-print center report-disclaimer" data-testid="report-disclaimer">
        {t.reportDisclaimer}
      </p>
    </>
  );
}
