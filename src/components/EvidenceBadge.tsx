import type { Lang } from '../engine/types';
import { EVIDENCE_LABEL, type EvidenceTag } from '../report/schema';

/** Small `[일간] [오행] [십신] [대운]` evidence badge shown next to report claims. */
export function EvidenceBadge({ tag, lang }: { tag: EvidenceTag; lang: Lang }) {
  return (
    <span className="evidence-badge" data-testid="evidence-tag" data-evidence={tag}>
      [{EVIDENCE_LABEL[tag][lang]}]
    </span>
  );
}
