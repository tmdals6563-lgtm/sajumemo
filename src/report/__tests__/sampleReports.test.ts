import { describe, expect, it } from 'vitest';
import { parseReportContent, parseFollowupAnswer } from '../../../api/_shared/reportContent';
import { calculateChart } from '../../engine/chart';
import { buildSanitizedChartPayload } from '../../engine/payload';
import type { BirthInput } from '../../engine/types';
import { PRODUCT_IDS, PRODUCT_SECTIONS } from '../schema';
import {
  buildSampleFollowup,
  buildSampleReport,
  defaultSamplePayload,
  partnerSamplePayload,
} from '../sampleReports';

const LANGS = ['ko', 'en', 'ja'] as const;

describe('sample reports match the M2 report schema for every product and language', () => {
  for (const productId of PRODUCT_IDS) {
    for (const lang of LANGS) {
      it(`${productId} · ${lang}`, () => {
        const report = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), productId, lang);
        const parsed = parseReportContent(JSON.stringify(report), { productId, lang });
        expect(parsed.sections.map((s) => s.id)).toEqual([...PRODUCT_SECTIONS[productId]]);
        for (const section of parsed.sections) {
          expect(section.evidence.length).toBeGreaterThan(0);
          expect(section.paragraphs.length).toBeGreaterThan(0);
        }
        // No birth data or nickname leaks into the report text.
        const text = JSON.stringify(report);
        expect(text).not.toContain('1998');
        expect(text).not.toContain('승민');
        expect(text).not.toContain('01-23');
      });
    }
  }
});

describe('sample report content follows the computed chart', () => {
  it('default sample is the 庚午 day pillar chart and the Korean report names it', () => {
    const ko = buildSampleReport(defaultSamplePayload(), null, 'full', 'ko');
    expect(ko.title).toContain('한낮의 칼날');
    expect(ko.sections[0].paragraphs.join(' ')).toContain('庚(경)');
    expect(ko.sections[0].paragraphs.join(' ')).toContain('불 3개');
    expect(ko.keywords.length).toBeGreaterThanOrEqual(3);
  });

  it('a different chart produces different facts (2000-02-04 21:40 → 庚辰 year pillar)', () => {
    const input: BirthInput = {
      nickname: '',
      calendar: 'solar',
      isLeapMonth: false,
      year: 2000,
      month: 2,
      day: 4,
      cityId: 'seoul',
      timeKnown: true,
      hour: 21,
      minute: 40,
      gender: 'male',
    };
    const payload = buildSanitizedChartPayload(calculateChart(input));
    const en = buildSampleReport(payload, null, 'full', 'en');
    expect(en.sections[0].paragraphs.join(' ')).toContain(payload.dayMaster.roman);
    expect(en.title.length).toBeGreaterThan(3);
    // The report must not carry anything that identifies the birth data.
    expect(JSON.stringify(en)).not.toContain('2000');
    expect(JSON.stringify(en)).not.toContain('21:40');
  });

  it('couple report compares both charts and falls back to the partner sample when none is given', () => {
    const ko = buildSampleReport(defaultSamplePayload(), null, 'couple', 'ko');
    expect(ko.sections.map((s) => s.id)).toEqual(['chemistry', 'conflict', 'tips']);
    const chemistry = ko.sections[0].paragraphs.join(' ');
    expect(chemistry).toContain('庚');
    expect(chemistry).toContain('己');
    expect(ko.sections[2].bullets?.length).toBe(3);
  });

  it('works in Japanese and English with the localised terms', () => {
    const ja = buildSampleReport(defaultSamplePayload(), null, 'newyear2027', 'ja');
    const jaText = ja.sections.map((s) => s.paragraphs.join(' ')).join(' ');
    expect(jaText).toContain('2027年');
    expect(jaText).toContain('丁未');
    expect(jaText).toContain('日干');

    const en = buildSampleReport(defaultSamplePayload(), null, 'bundle', 'en');
    const enText = en.sections.map((s) => s.paragraphs.join(' ')).join(' ');
    expect(enText).toContain('2027');
    expect(enText).toContain('Day Master');
    expect(en.sections.length).toBe(12);
  });

  it('bundle includes both full + newyear sections and stays within parser limits', () => {
    for (const lang of LANGS) {
      const bundle = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), 'bundle', lang);
      expect(bundle.sections.length).toBe(12);
      expect(() => parseReportContent(JSON.stringify(bundle), { productId: 'bundle', lang })).not.toThrow();
    }
  });
});

describe('sample follow-up answers are chart-specific and schema-valid', () => {
  const payload = defaultSamplePayload();

  it('classifies topics and answers in each language', () => {
    const loveKo = buildSampleFollowup('올해 연애운 어때?', payload, 'ko');
    expect(loveKo.answer).toContain('庚(경)');
    expect(loveKo.evidenceTags).toContain('ten_gods');
    expect(() => parseFollowupAnswer(JSON.stringify({ answer: loveKo.answer, evidenceTags: loveKo.evidenceTags }))).not.toThrow();

    const moneyEn = buildSampleFollowup('What about my money this year?', payload, 'en');
    expect(moneyEn.answer).toContain('wealth star');
    expect(moneyEn.evidenceTags).toContain('ten_gods');

    const workJa = buildSampleFollowup('仕事の運勢はどうですか', payload, 'ja');
    expect(workJa.answer).toContain('大運');
    expect(workJa.evidenceTags).toContain('luck');

    const general = buildSampleFollowup('미래가 궁금해요', payload, 'ko');
    expect(general.answer).toContain('연애, 돈, 일, 2027년');
    expect(general.evidenceTags.length).toBeGreaterThan(0);
  });

  it('never contains raw birth data', () => {
    for (const q of ['연애운', '돈', '일', '2027', '건강', 'hello']) {
      const a = buildSampleFollowup(q, payload, 'ko');
      expect(a.answer).not.toContain('1998');
      expect(a.answer).not.toContain('승민');
    }
  });
});
