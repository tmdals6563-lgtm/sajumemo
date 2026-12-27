import { useId, useState } from 'react';
import { EvidenceBadge } from './EvidenceBadge';
import type { Lang } from '../engine/types';
import { format, useApp } from '../state/AppContext';
import type { EvidenceTag } from '../report/schema';

export interface FollowupItem {
  question: string;
  answer: string;
  evidenceTags: EvidenceTag[];
}

export interface FollowupPanelProps {
  lang: Lang;
  remaining: number;
  total: number;
  items: FollowupItem[];
  /** Returns true when the question was accepted (and a slot consumed). */
  onSubmit: (question: string) => Promise<boolean> | boolean;
  busy: boolean;
  error: string | null;
  sample: boolean;
}

export const MAX_FOLLOWUP_LENGTH = 300;

export function FollowupPanel({ lang, remaining, total, items, onSubmit, busy, error, sample }: FollowupPanelProps) {
  const { t } = useApp();
  const [question, setQuestion] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const inputId = useId();
  const exhausted = remaining <= 0;
  const shownError = localError ?? error;

  const submit = async (): Promise<void> => {
    const clean = question.trim().replace(/\s+/g, ' ');
    if (exhausted || busy) return;
    if (!clean) {
      setLocalError(t.followupNeedQuestion);
      return;
    }
    if (clean.length > MAX_FOLLOWUP_LENGTH) {
      setLocalError(t.followupTooLong);
      return;
    }
    setLocalError(null);
    const accepted = await onSubmit(clean);
    if (accepted) setQuestion('');
  };

  return (
    <section className="section followup-section" aria-labelledby="followup-title" data-testid="followup-panel">
      <header className="section-head followup-head">
        <div>
          <span className="eyebrow">{t.followupEyebrow}</span>
          <h2 id="followup-title">{t.followupTitle}</h2>
        </div>
        <span
          className={`followup-badge ${exhausted ? 'is-empty' : ''}`}
          data-testid="followup-remaining"
          data-remaining={remaining}
          aria-live="polite"
        >
          {format(t.followupRemaining, { remaining, total })}
        </span>
      </header>

      {items.length > 0 && (
        <div className="followup-list">
          {items.map((item, i) => (
            <article key={i} className="card followup-item" data-testid="followup-answer">
              <p className="followup-q">
                <span className="followup-label">{t.followupQuestionLabel}</span>
                <span className="followup-q-text">{item.question}</span>
              </p>
              <div className="followup-a">
                <span className="followup-label">
                  {t.followupAnswerLabel}
                  {sample && <em className="followup-sample-tag">{t.followupSampleLabel}</em>}
                </span>
                {item.answer
                  .split(/\n{2,}/)
                  .filter((p) => p.trim())
                  .map((para, j) => (
                    <p key={j} className="report-para">
                      {para}
                    </p>
                  ))}
                <div className="evidence-row">
                  {item.evidenceTags.map((tag) => (
                    <EvidenceBadge key={tag} tag={tag} lang={lang} />
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {exhausted ? (
        <p className="followup-ended" data-testid="followup-ended" role="status">
          {t.followupEnded}
        </p>
      ) : (
        <form
          className="card followup-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label className="sr-only" htmlFor={inputId}>
            {t.followupPlaceholder}
          </label>
          <textarea
            id={inputId}
            className="followup-input"
            data-testid="followup-input"
            value={question}
            rows={2}
            maxLength={MAX_FOLLOWUP_LENGTH}
            placeholder={t.followupPlaceholder}
            disabled={busy}
            onChange={(e) => {
              setQuestion(e.target.value);
              setLocalError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
          />
          <div className="followup-form-foot">
            <span className="followup-count" data-testid="followup-count">
              {question.length} / {MAX_FOLLOWUP_LENGTH}
            </span>
            <button
              type="submit"
              className="btn btn-primary btn-small"
              data-testid="followup-submit"
              disabled={busy || !question.trim()}
              aria-disabled={busy || !question.trim()}
            >
              {busy ? t.followupSubmitting : t.followupSubmit}
            </button>
          </div>
          {shownError && (
            <p className="form-error" role="alert" data-testid="followup-error">
              {shownError}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
