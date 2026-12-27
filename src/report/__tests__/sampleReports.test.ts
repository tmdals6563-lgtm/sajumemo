import { describe, expect, it } from 'vitest';
import { parseReportContent, parseFollowupAnswer } from '../../../api/_shared/reportContent';
import { DAY_MASTER_CONTENT } from '../../content/dayMasters';
import { DAY_PILLAR_CONTENT } from '../../content/dayPillars';
import { ELEMENT_CONTENT } from '../../content/elements';
import { LEGAL, LEGAL_KEYS } from '../../content/legal';
import { PRODUCTS } from '../../content/products';
import { TEN_GOD_CONTENT } from '../../content/tenGods';
import { UI } from '../../i18n/ui';
import { calculateChart } from '../../engine/chart';
import { BRANCH_DATA, STEM_DATA } from '../../engine/core';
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
// Any Hangul syllable. Japanese output must not carry Korean readings such as 庚（경）.
const HANGUL = /[\uAC00-\uD7A3]/;
const BRAND_KO = '사주메모';

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectStrings(v, out));
  return out;
}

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

describe('Japanese output carries no Korean readings (Hangul)', () => {
  it('localised stem and branch readings are all Japanese or Hanja', () => {
    expect(STEM_DATA.map((s) => s.ja).join('')).not.toMatch(HANGUL);
    expect(BRANCH_DATA.map((b) => b.ja).join('')).not.toMatch(HANGUL);
    expect(STEM_DATA.every((s) => s.ja.length > 0)).toBe(true);
  });

  it('every JA sample report has zero Hangul and reads 庚 as かのえ', () => {
    for (const productId of PRODUCT_IDS) {
      for (const payload of [defaultSamplePayload(), partnerSamplePayload()]) {
        const ja = buildSampleReport(payload, partnerSamplePayload(), productId, 'ja');
        expect(JSON.stringify(ja)).not.toMatch(HANGUL);
      }
    }
    const full = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), 'full', 'ja');
    expect(full.summary).toContain('庚（かのえ）');
    expect(full.summary).not.toContain('庚（경）');
    expect(full.sections[0].paragraphs.join(' ')).toContain('庚（かのえ）');
    expect(full.sections[0].paragraphs.join(' ')).not.toContain('경');
    const couple = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), 'couple', 'ja');
    expect(JSON.stringify(couple)).not.toMatch(HANGUL);
  });

  it('every JA sample follow-up answer has zero Hangul', () => {
    const payload = defaultSamplePayload();
    const questions = ['恋愛運はどうですか', 'お金の運は？', '仕事の運勢はどうですか', '2027年の運勢は？', '健康は？', 'こんにちは'];
    const answers = questions.map((q) => buildSampleFollowup(q, payload, 'ja'));
    for (const a of answers) expect(JSON.stringify(a)).not.toMatch(HANGUL);
    expect(answers[0].answer).toContain('庚（かのえ）');
    expect(answers[5].answer).toContain('庚（かのえ）');
  });

  it('JA UI and content copy have no Hangul apart from the brand name 사주메모', () => {
    const jaStrings = [
      ...collectStrings(UI.ja),
      ...collectStrings(Object.values(DAY_MASTER_CONTENT).map((c) => c.ja)),
      ...collectStrings(Object.values(DAY_PILLAR_CONTENT).map((c) => c.ja)),
      ...collectStrings(Object.values(ELEMENT_CONTENT).map((c) => c.ja)),
      ...collectStrings(Object.values(TEN_GOD_CONTENT).map((c) => c.ja)),
      ...collectStrings(PRODUCTS.map((p) => p.ja)),
      ...collectStrings(LEGAL_KEYS.map((k) => LEGAL[k].ja)),
    ];
    for (const s of jaStrings) {
      expect(s.split(BRAND_KO).join('')).not.toMatch(HANGUL);
    }
  });
});

describe('sample reports are written in plain language (누가 봐도 쉽게)', () => {
  it('explains jargon right where it appears in ko / en / ja', () => {
    const ko = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), 'full', 'ko');
    expect(ko.summary).toContain('庚(경) 일간(나를 나타내는 중심 글자)');
    const koText = collectStrings(ko).join(' ');
    expect(koText).toContain('오행(목·화·토·금·수 다섯 기운)');
    expect(koText).toContain('십신(일간과 다른 글자의 관계를 열 가지 이름으로 나눈 것)');
    expect(koText).toContain('대운(10년마다 바뀌는 큰 운의 흐름)');
    expect(koText).toContain('일주)');
    expect(koText).toContain('관성(나를 바르게 잡아 주는 책임의 별)');

    const ja = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), 'full', 'ja');
    expect(ja.summary).toContain('庚（かのえ）の日干（自分を表す中心の一字）');
    const jaText = collectStrings(ja).join(' ');
    expect(jaText).toContain('五行（木・火・土・金・水の五つの気）');
    expect(jaText).toContain('通変星（日干とほかの文字の関係を表す十の星）');
    expect(jaText).toContain('大運（10年ごとに変わる大きな運の流れ）');
    expect(jaText).toContain('甲寅（きのえとら）');
    expect(jaText).toContain('官星（自分を律する責任の星）');

    const en = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), 'full', 'en');
    const enText = collectStrings(en).join(' ');
    expect(enText).toContain('Day Master (the character at the centre of your chart)');
    expect(enText).toContain('ten gods (ten relationship labels between your Day Master and the other characters)');
    expect(enText).toContain('luck cycle (a ten-year current that changes every ten years)');
    expect(enText).toContain('officer stars (the star of responsibility and order)');
  });

  it('keeps paragraphs clean (no double spaces) and short in every product and language', () => {
    for (const productId of PRODUCT_IDS) {
      for (const lang of LANGS) {
        const report = buildSampleReport(defaultSamplePayload(), partnerSamplePayload(), productId, lang);
        for (const section of report.sections) {
          for (const para of section.paragraphs) {
            expect(para).not.toMatch(/ {2,}/);
            expect(para.trim()).toBe(para);
            expect(para.length).toBeLessThan(700);
          }
        }
      }
    }
  });

  it('keeps each report oneLine in its own language (no leaked English in ko / ja)', () => {
    const ko = buildSampleReport(defaultSamplePayload(), null, 'full', 'ko');
    expect(ko.oneLine).toContain('한 줄로 말하면');
    expect(ko.oneLine).not.toMatch(/In one line|A chart built on/);
    const ja = buildSampleReport(defaultSamplePayload(), null, 'full', 'ja');
    expect(ja.oneLine).toContain('ひと言でいえば');
    expect(ja.oneLine).not.toMatch(/In one line|A chart built on/);
    const en = buildSampleReport(defaultSamplePayload(), null, 'full', 'en');
    expect(en.oneLine).toContain('In one line:');
  });
});
