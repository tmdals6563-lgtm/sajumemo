import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  drawOracleCard,
  oracleCardFilename,
  renderOracleCardToBlob,
  type OracleCard,
} from '../../oracle/oracleShareCard';
import { ORACLE_UI } from '../../oracle/oracleCopy';
import { navigate } from '../../router';
import { DOCUMENT_TITLE, useApp } from '../../state/AppContext';

/** Go to the home page's Saju chart form (used by the "go deeper with my Saju chart" CTA). */
export function goToSajuForm(): void {
  navigate('/');
  window.setTimeout(() => {
    const form = document.getElementById('birth-form');
    form?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const first = document.getElementById('nickname') as HTMLElement | null;
    first?.focus({ preventScroll: true });
  }, 120);
}

/** Sets a page-specific document title while the oracle page is mounted. */
export function useOracleTitle(title: string): void {
  const { lang } = useApp();
  useEffect(() => {
    document.title = `${title} · SajuMemo`;
    return () => {
      document.title = DOCUMENT_TITLE[lang];
    };
  }, [title, lang]);
}

export function OracleShareCard({ card }: { card: OracleCard }) {
  const { lang, t, showToast } = useApp();
  const o = ORACLE_UI[lang];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (canvasRef.current) drawOracleCard(canvasRef.current, card, lang);
  }, [card, lang]);

  const handleDownload = async (): Promise<void> => {
    setBusy(true);
    try {
      const blob = await renderOracleCardToBlob(card, lang);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = oracleCardFilename(card);
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      showToast(t.errGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="oracle-share" data-testid="oracle-share">
      <div className="oracle-share-controls">
        <span className="eyebrow">{o.shareTitle}</span>
        <button
          type="button"
          className="btn btn-primary"
          data-testid="oracle-download-card"
          onClick={() => void handleDownload()}
          disabled={busy}
        >
          {o.shareDownload}
        </button>
        <p className="fine-print">{o.shareHint}</p>
      </div>
      <div className="oracle-share-preview">
        <canvas ref={canvasRef} data-testid="oracle-share-canvas" role="img" aria-label={o.shareAlt} />
      </div>
    </div>
  );
}

/** Bottom call-to-action: go deeper with the Saju chart, or hop to another oracle. */
export function OracleCta({ children }: { children?: ReactNode }) {
  const { lang, t } = useApp();
  const o = ORACLE_UI[lang];
  return (
    <section className="oracle-cta" data-testid="oracle-cta" aria-label={o.ctaSaju}>
      <div className="oracle-cta-actions">
        <button type="button" className="btn btn-primary" data-testid="oracle-cta-saju" onClick={goToSajuForm}>
          {o.ctaSaju}
        </button>
        {children}
      </div>
      <p className="oracle-cta-note">{o.ctaSajuNote}</p>
      <div className="oracle-cta-links">
        <a className="back-link" href="#/oracle" data-testid="oracle-cta-hub">
          {o.otherOracles}
        </a>
        <a className="back-link" href="#/">
          {t.navHome}
        </a>
      </div>
    </section>
  );
}

/** Shared top bar for the three oracle pages: back to hub + home. */
export function OracleTopBar() {
  const { lang, t } = useApp();
  const o = ORACLE_UI[lang];
  return (
    <div className="oracle-topbar">
      <a className="back-link" href="#/oracle" data-testid="oracle-back">
        {o.backToHub}
      </a>
      <a className="btn btn-ghost btn-small" href="#/">
        {t.navHome}
      </a>
    </div>
  );
}
