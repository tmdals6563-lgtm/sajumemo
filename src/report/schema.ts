/**
 * SajuMemo M2 — report content contract shared by the AI backend (api/) and the viewer (src/).
 *
 * Pure types + constants only (no React, no DOM, no Node) so the Cloudflare Worker can import it
 * and bundle it. The server validates every LLM output against this contract before storing it.
 */
import type { ProductId } from '../content/products';
import type { Lang } from '../engine/types';

export type { ProductId };

export const REPORT_SCHEMA_VERSION = 'sajumemo.report.v1' as const;

export const PRODUCT_IDS: readonly ProductId[] = ['newyear2027', 'full', 'couple', 'bundle'];

/** How many follow-up questions each product includes (server is authoritative). */
export const PRODUCT_FOLLOWUPS: Record<ProductId, number> = {
  newyear2027: 1,
  full: 3,
  couple: 2,
  bundle: 4,
};

/** The only evidence tags a claim may carry. `[일간] [오행] [십신] [대운]` in the brief. */
export const EVIDENCE_TAGS = ['day_master', 'elements', 'ten_gods', 'luck'] as const;
export type EvidenceTag = (typeof EVIDENCE_TAGS)[number];

export const EVIDENCE_LABEL: Record<EvidenceTag, Record<Lang, string>> = {
  day_master: { ko: '일간', en: 'Day Master', ja: '日干' },
  elements: { ko: '오행', en: 'Five Elements', ja: '五行' },
  ten_gods: { ko: '십신', en: 'Ten Gods', ja: '通変星' },
  luck: { ko: '대운', en: 'Luck cycle', ja: '大運' },
};

/** Ordered section ids per product. The server rejects reports missing any of these. */
export const PRODUCT_SECTIONS: Record<ProductId, readonly string[]> = {
  newyear2027: ['year_overview', 'months_1_3', 'months_4_6', 'months_7_9', 'months_10_12', 'opportunity', 'caution'],
  full: ['temperament', 'love', 'wealth', 'career', 'luck_10y'],
  couple: ['chemistry', 'conflict', 'tips'],
  bundle: [
    'temperament',
    'love',
    'wealth',
    'career',
    'luck_10y',
    'year_overview',
    'months_1_3',
    'months_4_6',
    'months_7_9',
    'months_10_12',
    'opportunity',
    'caution',
  ],
};

/** Every section id that exists across products (for section briefs in prompts). */
export const ALL_SECTION_IDS: readonly string[] = Array.from(
  new Set(PRODUCT_IDS.flatMap((id) => PRODUCT_SECTIONS[id])),
);

export interface ReportSection {
  id: string;
  title: string;
  paragraphs: string[];
  evidence: EvidenceTag[];
  bullets?: string[];
}

export interface ReportPoint {
  text: string;
  evidence: EvidenceTag[];
}

export interface ReportContent {
  schemaVersion: typeof REPORT_SCHEMA_VERSION;
  productId: ProductId;
  lang: Lang;
  title: string;
  oneLine: string;
  summary: string;
  sections: ReportSection[];
  strengths: ReportPoint[];
  cautions: ReportPoint[];
  keywords: string[];
}

export interface FollowupAnswer {
  answer: string;
  evidenceTags: EvidenceTag[];
}

export function isProductId(value: unknown): value is ProductId {
  return typeof value === 'string' && (PRODUCT_IDS as readonly string[]).includes(value);
}

export function isLang(value: unknown): value is Lang {
  return value === 'ko' || value === 'en' || value === 'ja';
}

export function isEvidenceTag(value: unknown): value is EvidenceTag {
  return typeof value === 'string' && (EVIDENCE_TAGS as readonly string[]).includes(value);
}
