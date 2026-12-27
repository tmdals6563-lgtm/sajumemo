/** Shared test fixtures for the M2 API tests (never bundled into the Worker). */
import type { Lang } from '../../src/engine/types';
import {
  PRODUCT_SECTIONS,
  REPORT_SCHEMA_VERSION,
  type EvidenceTag,
  type ProductId,
  type ReportContent,
} from '../../src/report/schema';

export function makeReportJson(productId: ProductId, lang: Lang): ReportContent {
  const evidence: EvidenceTag[] = ['day_master', 'elements'];
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    productId,
    lang,
    title: 'Test report',
    oneLine: 'One line summary',
    summary: 'Summary text for the test report.',
    sections: PRODUCT_SECTIONS[productId].map((id) => ({
      id,
      title: `Section ${id}`,
      paragraphs: ['Paragraph one of the section.', 'Paragraph two of the section.'],
      evidence,
    })),
    strengths: [
      { text: 'Strength one', evidence: ['day_master'] },
      { text: 'Strength two', evidence: ['ten_gods'] },
    ],
    cautions: [
      { text: 'Caution one', evidence: ['elements'] },
      { text: 'Caution two', evidence: ['luck'] },
    ],
    keywords: ['one', 'two', 'three'],
  };
}

export function jsonResponseOf(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}
