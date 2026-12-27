/**
 * Validates LLM output (report + follow-up answer) before it is stored or returned.
 *
 * The model is asked for strict JSON, but we never trust it: code fences are stripped, every
 * field is length-limited, section ids must match the product's required set, and every claim
 * must carry at least one known evidence tag ([일간] [오행] [십신] [대운]).
 */
import {
  EVIDENCE_TAGS,
  PRODUCT_SECTIONS,
  REPORT_SCHEMA_VERSION,
  isEvidenceTag,
  isProductId,
  type EvidenceTag,
  type FollowupAnswer,
  type ProductId,
  type ReportContent,
  type ReportPoint,
  type ReportSection,
} from '../../src/report/schema';
import type { Lang } from '../../src/engine/types';

export class ReportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ReportValidationError';
  }
}

export const REPORT_LIMITS = {
  totalChars: 40000,
  title: 80,
  oneLine: 160,
  summary: 600,
  sectionTitle: 60,
  paragraph: 1500,
  paragraphs: 6,
  bullet: 240,
  bullets: 6,
  strengthsMin: 2,
  strengthsMax: 5,
  cautionsMin: 2,
  cautionsMax: 4,
  keywordsMin: 3,
  keywordsMax: 8,
  keyword: 40,
  followupAnswer: 4000,
} as const;

const TAG_ALIASES: Record<string, EvidenceTag> = {
  // canonical
  day_master: 'day_master',
  elements: 'elements',
  ten_gods: 'ten_gods',
  luck: 'luck',
  // Korean
  일간: 'day_master',
  오행: 'elements',
  십신: 'ten_gods',
  대운: 'luck',
  // English
  daymaster: 'day_master',
  'day master': 'day_master',
  element: 'elements',
  five_elements: 'elements',
  'five elements': 'elements',
  tengods: 'ten_gods',
  'ten gods': 'ten_gods',
  luckcycle: 'luck',
  'luck cycle': 'luck',
  luck_cycle: 'luck',
  // Japanese
  日干: 'day_master',
  五行: 'elements',
  通変星: 'ten_gods',
  大運: 'luck',
  通变星: 'ten_gods',
};

/** Accepts canonical ids and the bracket/word forms the model sometimes returns. */
export function normalizeEvidenceTag(value: unknown): EvidenceTag | null {
  if (typeof value !== 'string') return null;
  if (isEvidenceTag(value)) return value;
  const cleaned = value.trim().replace(/^\[|\]$/g, '').replace(/\(.*\)$/, '').trim();
  if (isEvidenceTag(cleaned)) return cleaned;
  const key = cleaned.toLowerCase();
  return TAG_ALIASES[key] ?? TAG_ALIASES[cleaned] ?? null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Removes control characters (keeps newlines) and trims. */
export function cleanText(value: string): string {
  let out = '';
  for (const ch of value.replace(/\r\n?/g, '\n')) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === '\n') {
      out += ch;
    } else if (code >= 0x20 && code !== 0x7f && code !== 0xfeff && code !== 0x200b) {
      out += ch;
    }
  }
  return out.trim();
}

function requireText(value: unknown, max: number, where: string): string {
  if (typeof value !== 'string') throw new ReportValidationError(`${where} must be a string.`);
  const text = cleanText(value);
  if (!text) throw new ReportValidationError(`${where} is empty.`);
  if (text.length > max) throw new ReportValidationError(`${where} is too long (${text.length} > ${max}).`);
  return text;
}

function evidenceList(value: unknown, where: string, min = 1, max = 4): EvidenceTag[] {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
  const tags: EvidenceTag[] = [];
  for (const item of raw) {
    const tag = normalizeEvidenceTag(item);
    if (!tag) throw new ReportValidationError(`${where} has an unknown evidence tag.`);
    if (!tags.includes(tag)) tags.push(tag);
  }
  if (tags.length < min) throw new ReportValidationError(`${where} needs at least ${min} evidence tag.`);
  if (tags.length > max) return tags.slice(0, max);
  return tags;
}

function parsePoints(value: unknown, where: string, min: number, max: number): ReportPoint[] {
  if (!Array.isArray(value)) throw new ReportValidationError(`${where} must be an array.`);
  if (value.length < min || value.length > max) {
    throw new ReportValidationError(`${where} must have ${min}–${max} items.`);
  }
  return value.map((item, i) => {
    if (!isRecord(item)) throw new ReportValidationError(`${where}[${i}] must be an object.`);
    return {
      text: requireText(item.text, 300, `${where}[${i}].text`),
      evidence: evidenceList(item.evidence, `${where}[${i}].evidence`),
    };
  });
}

function parseSection(value: unknown, index: number): ReportSection {
  if (!isRecord(value)) throw new ReportValidationError(`sections[${index}] must be an object.`);
  const id = typeof value.id === 'string' ? value.id.trim() : '';
  if (!id) throw new ReportValidationError(`sections[${index}].id is missing.`);
  const title = requireText(value.title, REPORT_LIMITS.sectionTitle, `sections[${index}].title`);
  if (!Array.isArray(value.paragraphs) || value.paragraphs.length === 0 || value.paragraphs.length > REPORT_LIMITS.paragraphs) {
    throw new ReportValidationError(`sections[${index}].paragraphs must have 1–${REPORT_LIMITS.paragraphs} paragraphs.`);
  }
  const paragraphs = value.paragraphs.map((p, j) =>
    requireText(p, REPORT_LIMITS.paragraph, `sections[${index}].paragraphs[${j}]`),
  );
  const evidence = evidenceList(value.evidence, `sections[${index}].evidence`);
  const section: ReportSection = { id, title, paragraphs, evidence };
  if (value.bullets !== undefined && value.bullets !== null) {
    if (!Array.isArray(value.bullets) || value.bullets.length > REPORT_LIMITS.bullets) {
      throw new ReportValidationError(`sections[${index}].bullets must be an array of at most ${REPORT_LIMITS.bullets}.`);
    }
    const bullets = value.bullets.map((b, j) => requireText(b, REPORT_LIMITS.bullet, `sections[${index}].bullets[${j}]`));
    if (bullets.length > 0) section.bullets = bullets;
  }
  return section;
}

function stripCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fence ? fence[1].trim() : trimmed;
}

function tryParseJson(rawText: string): unknown {
  const text = stripCodeFence(rawText);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    // Some models add a sentence before the JSON object — take the outermost object only.
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1)) as unknown;
      } catch {
        /* fall through */
      }
    }
    throw new ReportValidationError('Model output is not valid JSON.');
  }
}

export interface ExpectedReport {
  productId: ProductId;
  lang: Lang;
}

/** Parses and validates the model's report JSON. Throws ReportValidationError. */
export function parseReportContent(rawText: string, expected: ExpectedReport): ReportContent {
  const raw = tryParseJson(rawText);
  if (!isRecord(raw)) throw new ReportValidationError('Report must be a JSON object.');

  if (raw.productId !== undefined && raw.productId !== expected.productId) {
    throw new ReportValidationError('Report productId does not match.');
  }
  if (raw.lang !== undefined && raw.lang !== expected.lang) {
    throw new ReportValidationError('Report language does not match.');
  }
  if (!isProductId(expected.productId)) throw new ReportValidationError('Unknown product.');

  const title = requireText(raw.title, REPORT_LIMITS.title, 'title');
  const oneLine = requireText(raw.oneLine, REPORT_LIMITS.oneLine, 'oneLine');
  const summary = requireText(raw.summary, REPORT_LIMITS.summary, 'summary');

  if (!Array.isArray(raw.sections)) throw new ReportValidationError('sections must be an array.');
  const sections = raw.sections.map((s, i) => parseSection(s, i));
  const required = PRODUCT_SECTIONS[expected.productId];

  const byId = new Map<string, ReportSection>();
  for (const section of sections) {
    if (!required.includes(section.id)) {
      throw new ReportValidationError(`Unexpected section id "${section.id}" for ${expected.productId}.`);
    }
    if (byId.has(section.id)) throw new ReportValidationError(`Duplicate section id "${section.id}".`);
    byId.set(section.id, section);
  }
  const ordered: ReportSection[] = [];
  for (const id of required) {
    const section = byId.get(id);
    if (!section) throw new ReportValidationError(`Missing section "${id}".`);
    ordered.push(section);
  }

  const strengths = parsePoints(raw.strengths, 'strengths', REPORT_LIMITS.strengthsMin, REPORT_LIMITS.strengthsMax);
  const cautions = parsePoints(raw.cautions, 'cautions', REPORT_LIMITS.cautionsMin, REPORT_LIMITS.cautionsMax);

  if (!Array.isArray(raw.keywords) || raw.keywords.length < REPORT_LIMITS.keywordsMin || raw.keywords.length > REPORT_LIMITS.keywordsMax) {
    throw new ReportValidationError(`keywords must have ${REPORT_LIMITS.keywordsMin}–${REPORT_LIMITS.keywordsMax} items.`);
  }
  const keywords = raw.keywords.map((k, i) => requireText(k, REPORT_LIMITS.keyword, `keywords[${i}]`));

  const report: ReportContent = {
    schemaVersion: REPORT_SCHEMA_VERSION,
    productId: expected.productId,
    lang: expected.lang,
    title,
    oneLine,
    summary,
    sections: ordered,
    strengths,
    cautions,
    keywords,
  };

  const total = JSON.stringify(report).length;
  if (total > REPORT_LIMITS.totalChars) {
    throw new ReportValidationError(`Report is too large (${total} > ${REPORT_LIMITS.totalChars}).`);
  }
  return report;
}

/** Parses the follow-up answer JSON: `{ "answer": "...", "evidenceTags": [...] }`. */
export function parseFollowupAnswer(rawText: string): FollowupAnswer {
  const raw = tryParseJson(rawText);
  if (!isRecord(raw)) throw new ReportValidationError('Follow-up answer must be a JSON object.');
  const answer = requireText(raw.answer, REPORT_LIMITS.followupAnswer, 'answer');
  const tags = evidenceList(raw.evidenceTags ?? raw.evidence, 'evidenceTags', 1, 3);
  return { answer, evidenceTags: tags };
}

/** Checks a report object that was already stored (e.g. before serving). */
export function isValidReportObject(value: unknown, expected: ExpectedReport): value is ReportContent {
  try {
    const parsed = parseReportContent(JSON.stringify(value), expected);
    return parsed.schemaVersion === REPORT_SCHEMA_VERSION && EVIDENCE_TAGS.length === 4;
  } catch {
    return false;
  }
}
