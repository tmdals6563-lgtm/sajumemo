import { describe, expect, it } from 'vitest';
import { parseFollowupAnswer, parseReportContent, normalizeEvidenceTag, ReportValidationError } from './reportContent';
import { makeReportJson } from './testFixtures';

describe('parseReportContent (LLM output gate)', () => {
  it('accepts a well-formed report for every product and language', () => {
    for (const productId of ['newyear2027', 'full', 'couple', 'bundle'] as const) {
      for (const lang of ['ko', 'en', 'ja'] as const) {
        const raw = JSON.stringify(makeReportJson(productId, lang));
        const parsed = parseReportContent(raw, { productId, lang });
        expect(parsed.productId).toBe(productId);
        expect(parsed.lang).toBe(lang);
        expect(parsed.sections.length).toBe(makeReportJson(productId, lang).sections.length);
      }
    }
  });

  it('strips code fences and reorders sections into the product order', () => {
    const report = makeReportJson('full', 'ko');
    const shuffled = { ...report, sections: [...report.sections].reverse() };
    const raw = '```json\n' + JSON.stringify(shuffled) + '\n```';
    const parsed = parseReportContent(raw, { productId: 'full', lang: 'ko' });
    expect(parsed.sections.map((s) => s.id)).toEqual(['temperament', 'love', 'wealth', 'career', 'luck_10y']);
  });

  it('rejects missing, duplicate or unexpected sections', () => {
    const report = makeReportJson('full', 'ko');
    const missing = { ...report, sections: report.sections.slice(0, 3) };
    expect(() => parseReportContent(JSON.stringify(missing), { productId: 'full', lang: 'ko' })).toThrow(ReportValidationError);

    const dup = { ...report, sections: [...report.sections, report.sections[0]] };
    expect(() => parseReportContent(JSON.stringify(dup), { productId: 'full', lang: 'ko' })).toThrow(/Duplicate/);

    const extra = {
      ...report,
      sections: [...report.sections, { id: 'bonus', title: 'x', paragraphs: ['y'], evidence: ['luck'] }],
    };
    expect(() => parseReportContent(JSON.stringify(extra), { productId: 'full', lang: 'ko' })).toThrow(/Unexpected section/);
  });

  it('requires evidence on every section, strength and caution and normalizes bracket forms', () => {
    const report = makeReportJson('full', 'ko');
    const bridged = {
      ...report,
      sections: report.sections.map((s) => ({ ...s, evidence: ['[일간]', '오행'] })),
    };
    const parsed = parseReportContent(JSON.stringify(bridged), { productId: 'full', lang: 'ko' });
    expect(parsed.sections[0].evidence).toEqual(['day_master', 'elements']);

    const noEvidence = {
      ...report,
      sections: report.sections.map((s, i) => (i === 0 ? { ...s, evidence: [] } : s)),
    };
    expect(() => parseReportContent(JSON.stringify(noEvidence), { productId: 'full', lang: 'ko' })).toThrow(/evidence/);

    const badTag = {
      ...report,
      strengths: [{ text: 'x', evidence: ['vibes'] }, report.strengths[1]],
    };
    expect(() => parseReportContent(JSON.stringify(badTag), { productId: 'full', lang: 'ko' })).toThrow(/unknown evidence/);
  });

  it('enforces length limits and rejects non-JSON or mismatched product/lang', () => {
    const report = makeReportJson('full', 'ko');
    expect(() => parseReportContent('not json at all', { productId: 'full', lang: 'ko' })).toThrow(ReportValidationError);
    expect(() => parseReportContent(JSON.stringify(report), { productId: 'couple', lang: 'ko' })).toThrow(/productId/);
    expect(() => parseReportContent(JSON.stringify(report), { productId: 'full', lang: 'en' })).toThrow(/language/);

    const longTitle = { ...report, title: 'x'.repeat(200) };
    expect(() => parseReportContent(JSON.stringify(longTitle), { productId: 'full', lang: 'ko' })).toThrow(/too long/);

    const tooFewKeywords = { ...report, keywords: ['one'] };
    expect(() => parseReportContent(JSON.stringify(tooFewKeywords), { productId: 'full', lang: 'ko' })).toThrow(/keywords/);
  });

  it('normalizes evidence tag aliases', () => {
    expect(normalizeEvidenceTag('day_master')).toBe('day_master');
    expect(normalizeEvidenceTag('[오행]')).toBe('elements');
    expect(normalizeEvidenceTag('Ten Gods')).toBe('ten_gods');
    expect(normalizeEvidenceTag('大運')).toBe('luck');
    expect(normalizeEvidenceTag('something')).toBeNull();
    expect(normalizeEvidenceTag(42)).toBeNull();
  });
});

describe('parseFollowupAnswer', () => {
  it('accepts a valid answer with evidence tags', () => {
    const parsed = parseFollowupAnswer('{"answer":"첫 문단.\\n\\n둘째 문단.","evidenceTags":["day_master","luck"]}');
    expect(parsed.answer).toContain('첫 문단');
    expect(parsed.evidenceTags).toEqual(['day_master', 'luck']);
  });

  it('rejects answers without evidence or with an empty body', () => {
    expect(() => parseFollowupAnswer('{"answer":"ok","evidenceTags":[]}')).toThrow(ReportValidationError);
    expect(() => parseFollowupAnswer('{"answer":"   ","evidenceTags":["luck"]}')).toThrow(ReportValidationError);
    expect(() => parseFollowupAnswer(JSON.stringify({ answer: 'x'.repeat(5000), evidenceTags: ['luck'] }))).toThrow(/too long/);
  });
});
