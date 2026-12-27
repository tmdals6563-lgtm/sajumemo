import { useEffect, useRef, useState } from 'react';
import { drawShareCard, renderShareCardToBlob } from '../engine/shareCard';
import type { ShareCardRatio } from '../engine/types';
import { useApp } from '../state/AppContext';

export function EnergyCard() {
  const { t, lang, chart, showToast } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState<ShareCardRatio>('1:1');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (canvasRef.current && chart) {
      drawShareCard(canvasRef.current, chart, lang, ratio);
    }
  }, [chart, lang, ratio]);

  if (!chart) return null;

  const handleDownload = async (): Promise<void> => {
    setBusy(true);
    try {
      const blob = await renderShareCardToBlob(chart, lang, ratio);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = ratio === '1:1' ? t.cardFileFeed : t.cardFileStory;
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
    <div className="energy-card" data-testid="energy-card">
      <div className="energy-controls">
        <p className="energy-desc">{t.cardDesc}</p>
        <div className="energy-actions">
          <div className="segmented" role="group" aria-label={t.cardRatio}>
            <button
              type="button"
              data-testid="ratio-1x1"
              aria-pressed={ratio === '1:1'}
              onClick={() => setRatio('1:1')}
            >
              {t.cardRatioFeed}
            </button>
            <button
              type="button"
              data-testid="ratio-9x16"
              aria-pressed={ratio === '9:16'}
              onClick={() => setRatio('9:16')}
            >
              {t.cardRatioStory}
            </button>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="download-card"
            onClick={() => void handleDownload()}
            disabled={busy}
          >
            {t.cardDownload}
          </button>
        </div>
        <p className="fine-print">{t.cardPrivacyHint}</p>
      </div>

      <div className={`energy-preview ${ratio === '1:1' ? 'energy-preview-feed' : 'energy-preview-story'}`}>
        <canvas ref={canvasRef} data-testid="share-canvas" aria-label={t.sectionCard} role="img" />
      </div>
    </div>
  );
}
