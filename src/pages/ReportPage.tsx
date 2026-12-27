import { useEffect, useMemo, useState } from 'react';
import { FollowupPanel, type FollowupItem } from '../components/FollowupPanel';
import { ReportViewer } from '../components/ReportViewer';
import { SealStamp } from '../components/BrandMark';
import { PRODUCTS, type ProductId } from '../content/products';
import { buildSanitizedChartPayload } from '../engine/payload';
import type { Lang } from '../engine/types';
import { useApp } from '../state/AppContext';
import {
  apiAskFollowup,
  apiCreateReport,
  apiDeleteReport,
  apiGetReport,
  isApiConfigured,
  ReportApiError,
  type LiveReportResponse,
} from '../report/api';
import {
  buildSampleFollowup,
  buildSampleReport,
  defaultSamplePayload,
  partnerSamplePayload,
} from '../report/sampleReports';
import { PRODUCT_FOLLOWUPS, type ReportContent } from '../report/schema';

export type ReportRoute = { mode: 'sample'; productId: ProductId } | { mode: 'live'; token: string };

type LiveState = 'loading' | 'ready' | 'offline' | 'notfound' | 'expired' | 'error';

export function ReportPage({ route }: { route: ReportRoute }) {
  const { t, lang, chart: ctxChart, showToast } = useApp();
  const routeKey = route.mode === 'sample' ? `sample:${route.productId}` : `live:${route.token}`;
  const liveToken = route.mode === 'live' ? route.token : '';
  const sampleProductId: ProductId = route.mode === 'sample' ? route.productId : 'full';
  const isSample = route.mode === 'sample';

  const samplePayload = useMemo(
    () => (ctxChart ? buildSanitizedChartPayload(ctxChart) : defaultSamplePayload()),
    [ctxChart],
  );
  const partnerPayload = useMemo(() => partnerSamplePayload(), []);

  const [sampleRemaining, setSampleRemaining] = useState<number>(() => PRODUCT_FOLLOWUPS[sampleProductId]);
  const [sampleItems, setSampleItems] = useState<FollowupItem[]>([]);

  const [live, setLive] = useState<LiveReportResponse | null>(null);
  const [liveState, setLiveState] = useState<LiveState>('loading');
  const [liveItems, setLiveItems] = useState<FollowupItem[]>([]);
  const [reloadTick, setReloadTick] = useState(0);

  const [busy, setBusy] = useState(false);
  const [followupError, setFollowupError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [copied, setCopied] = useState(false);

  // Reset per-route state when the route changes.
  useEffect(() => {
    setDeleted(false);
    setConfirmOpen(false);
    setCopied(false);
    setFollowupError(null);
    setGenerateError(null);
    if (route.mode === 'sample') {
      setSampleRemaining(PRODUCT_FOLLOWUPS[route.productId]);
      setSampleItems([]);
    } else {
      setLiveItems([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  // Live mode: load the report from the API.
  useEffect(() => {
    if (!liveToken) return;
    if (!isApiConfigured()) {
      setLiveState('offline');
      return;
    }
    let cancelled = false;
    setLiveState('loading');
    setLive(null);
    apiGetReport(liveToken)
      .then((res) => {
        if (cancelled) return;
        setLive(res);
        setLiveItems(
          res.followups
            .filter((f) => f.status === 'answered' && typeof f.answer === 'string')
            .map((f) => ({ question: f.question, answer: f.answer as string, evidenceTags: f.evidenceTags })),
        );
        setLiveState('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ReportApiError) {
          if (err.status === 404) setLiveState('notfound');
          else if (err.status === 410) setLiveState(err.code === 'expired' ? 'expired' : 'notfound');
          else setLiveState('error');
        } else {
          setLiveState('error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [liveToken, reloadTick]);

  const sampleReport = useMemo<ReportContent>(
    () => buildSampleReport(samplePayload, sampleProductId === 'couple' ? partnerPayload : null, sampleProductId, lang),
    [samplePayload, sampleProductId, partnerPayload, lang],
  );

  const productId: ProductId = isSample ? sampleProductId : live?.productId ?? 'full';
  const productName = (PRODUCTS.find((p) => p.id === productId) ?? PRODUCTS[1])[lang].name;
  const liveContent: ReportContent | null = live?.status === 'ready' && live.report ? live.report : null;
  const content: ReportContent | null = isSample ? sampleReport : liveContent;
  const reportLang: Lang = isSample ? lang : liveContent?.lang ?? live?.lang ?? lang;
  const chartForView = isSample ? samplePayload : live?.chart ?? null;
  const partnerForView = isSample ? (sampleProductId === 'couple' ? partnerPayload : null) : live?.partnerChart ?? null;

  const remaining = isSample ? sampleRemaining : live?.followupRemaining ?? 0;
  const total = isSample ? PRODUCT_FOLLOWUPS[sampleProductId] : live?.followupTotal ?? 0;
  const items = isSample ? sampleItems : liveItems;

  const handleFollowup = async (question: string): Promise<boolean> => {
    setFollowupError(null);
    if (isSample) {
      const answer = buildSampleFollowup(question, samplePayload, lang);
      setSampleItems((prev) => [...prev, { question, answer: answer.answer, evidenceTags: answer.evidenceTags }]);
      setSampleRemaining((r) => Math.max(0, r - 1));
      return true;
    }
    if (!live || !liveToken) return false;
    setBusy(true);
    try {
      const res = await apiAskFollowup(liveToken, question);
      setLiveItems((prev) => [...prev, { question: res.question, answer: res.answer, evidenceTags: res.evidenceTags }]);
      setLive((prev) =>
        prev ? { ...prev, followupRemaining: res.followupRemaining, followupTotal: res.followupTotal } : prev,
      );
      return true;
    } catch (err) {
      if (err instanceof ReportApiError) {
        if (err.status === 409 && err.code === 'followups_exhausted') {
          setLive((prev) => (prev ? { ...prev, followupRemaining: 0 } : prev));
          setFollowupError(t.followupEnded);
        } else if (err.status === 502 || err.status === 503 || err.status === 504 || err.status === 0) {
          setFollowupError(`${t.followupErrorNetwork} ${t.followupRestoredNote}`);
        } else {
          setFollowupError(t.followupErrorNetwork);
        }
      } else {
        setFollowupError(t.followupErrorNetwork);
      }
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = async (): Promise<void> => {
    if (!liveToken || !ctxChart) return;
    setGenerating(true);
    setGenerateError(null);
    try {
      const payload = buildSanitizedChartPayload(ctxChart);
      const res = await apiCreateReport(liveToken, payload);
      setLive((prev) => ({
        status: 'ready',
        productId: res.productId,
        lang: res.lang,
        chart: res.chart ?? payload,
        partnerChart: res.partnerChart ?? null,
        report: res.report,
        followups: prev?.followups ?? [],
        followupRemaining: res.followupRemaining,
        followupTotal: res.followupTotal,
        createdAt: prev?.createdAt ?? '',
        expiresAt: prev?.expiresAt ?? '',
      }));
    } catch {
      setGenerateError(t.reportGenerateError);
    } finally {
      setGenerating(false);
    }
  };

  const copyLink = async (): Promise<void> => {
    const url = window.location.href;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      showToast(t.reportLinkCopied);
    } else {
      showToast(t.reportLinkCopyFailed);
    }
  };

  const confirmDelete = async (): Promise<void> => {
    if (isSample) {
      setDeleted(true);
      setConfirmOpen(false);
      return;
    }
    if (!liveToken) return;
    setDeleteBusy(true);
    try {
      await apiDeleteReport(liveToken);
      setDeleted(true);
      setConfirmOpen(false);
    } catch {
      showToast(t.reportDeleteError);
    } finally {
      setDeleteBusy(false);
    }
  };

  // ---------------------------------------------------------------- simple states

  if (deleted) {
    return (
      <main className="shell page-empty report-deleted" id="main" data-testid="report-deleted">
        <div className="hero-eyebrow-row">
          <span className="eyebrow">{t.reportEyebrow}</span>
          <SealStamp size={22} />
        </div>
        <h1>{t.reportDeletedTitle}</h1>
        <p>{t.reportDeletedBody}</p>
        <div className="report-end-actions">
          <a className="btn btn-primary" href="#/">
            {t.reportDeletedHome}
          </a>
          <a className="btn btn-outline" href="#/report/sample/full">
            {t.reportDeletedSample}
          </a>
        </div>
      </main>
    );
  }

  if (route.mode === 'live') {
    if (liveState === 'offline') {
      return (
        <main className="shell page-empty" id="main" data-testid="report-offline">
          <div className="hero-eyebrow-row">
            <span className="eyebrow">{t.reportEyebrow}</span>
            <SealStamp size={22} />
          </div>
          <h1>{t.reportOfflineTitle}</h1>
          <p>{t.reportOfflineBody}</p>
          <div className="report-end-actions">
            <a className="btn btn-primary" href="#/report/sample/full">
              {t.reportOfflineSample}
            </a>
            <a className="btn btn-outline" href="#/">
              {t.reportOfflineHome}
            </a>
          </div>
        </main>
      );
    }
    if (liveState === 'loading' && !content) {
      return (
        <main className="shell page-empty" id="main" data-testid="report-loading" aria-busy="true">
          <span className="eyebrow">{t.reportEyebrow}</span>
          <h1>{t.reportLoading}</h1>
        </main>
      );
    }
    if (liveState === 'notfound' || liveState === 'expired') {
      return (
        <main className="shell page-empty" id="main" data-testid={liveState === 'expired' ? 'report-expired' : 'report-not-found'}>
          <span className="eyebrow">{t.reportEyebrow}</span>
          <h1>{liveState === 'expired' ? t.reportExpiredTitle : t.reportNotFoundTitle}</h1>
          <p>{liveState === 'expired' ? t.reportExpiredBody : t.reportNotFoundBody}</p>
          <div className="report-end-actions">
            <a className="btn btn-primary" href="#/">
              {t.reportOfflineHome}
            </a>
            <a className="btn btn-outline" href="#/report/sample/full">
              {t.reportOfflineSample}
            </a>
          </div>
        </main>
      );
    }
    if (liveState === 'error') {
      return (
        <main className="shell page-empty" id="main" data-testid="report-error">
          <span className="eyebrow">{t.reportEyebrow}</span>
          <h1>{t.reportNotFoundTitle}</h1>
          <p>{t.followupErrorNetwork}</p>
          <div className="report-end-actions">
            <button type="button" className="btn btn-primary" data-testid="report-retry" onClick={() => setReloadTick((n) => n + 1)}>
              {t.reportRetry}
            </button>
            <a className="btn btn-outline" href="#/">
              {t.reportOfflineHome}
            </a>
          </div>
        </main>
      );
    }
    if (!content) {
      // Paid link exists, but the chart has not been submitted from a browser yet.
      return (
        <main className="shell page-empty" id="main" data-testid="report-pending">
          <div className="hero-eyebrow-row">
            <span className="eyebrow">{t.reportEyebrow}</span>
            <SealStamp size={22} />
          </div>
          <h1>{t.reportPendingTitle}</h1>
          <p>{generating ? t.reportPendingGenerating : ctxChart ? t.reportPendingBody : t.reportPendingNoChart}</p>
          {generateError && (
            <p className="form-error" role="alert" data-testid="report-generate-error">
              {generateError}
            </p>
          )}
          <div className="report-end-actions">
            {ctxChart ? (
              <button
                type="button"
                className="btn btn-primary"
                data-testid="report-generate"
                disabled={generating}
                aria-disabled={generating}
                onClick={() => void handleGenerate()}
              >
                {generating ? t.reportPendingGenerating : t.reportPendingGenerate}
              </button>
            ) : (
              <a className="btn btn-primary" href="#/">
                {t.reportPendingHome}
              </a>
            )}
            <a className="btn btn-outline" href="#/">
              {t.reportOfflineHome}
            </a>
          </div>
        </main>
      );
    }
  }

  if (!content) return null;

  return (
    <main className="shell report-main" id="main" data-testid="report-page" data-mode={isSample ? 'sample' : 'live'}>
      {isSample && (
        <div className="report-sample-banner" role="status" data-testid="report-sample-badge">
          <strong>{t.reportSampleBadge}</strong>
          <span>{t.reportSampleNote}</span>
        </div>
      )}

      <div className="report-actions" data-testid="report-actions">
        <button
          type="button"
          className="btn btn-outline btn-small"
          data-testid="report-copy-link"
          data-copied={copied ? 'true' : 'false'}
          onClick={() => void copyLink()}
        >
          {copied ? t.reportActionCopied : t.reportActionCopy}
        </button>
        <button
          type="button"
          className="btn btn-outline btn-small"
          data-testid="report-print"
          onClick={() => window.print()}
        >
          {t.reportActionPrint}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-small"
          data-testid="report-delete-open"
          onClick={() => setConfirmOpen(true)}
        >
          {t.reportActionDelete}
        </button>
      </div>

      {confirmOpen && (
        <div
          className="card report-confirm"
          role="alertdialog"
          aria-labelledby="report-delete-title"
          data-testid="report-delete-dialog"
        >
          <h2 id="report-delete-title">{t.reportDeleteTitle}</h2>
          <p>{t.reportDeleteBody}</p>
          <div className="report-confirm-actions">
            <button
              type="button"
              className="btn btn-outline btn-small"
              data-testid="report-delete-cancel"
              disabled={deleteBusy}
              onClick={() => setConfirmOpen(false)}
            >
              {t.reportDeleteCancel}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-small"
              data-testid="report-delete-confirm"
              disabled={deleteBusy}
              onClick={() => void confirmDelete()}
            >
              {t.reportDeleteConfirm}
            </button>
          </div>
        </div>
      )}

      <ReportViewer
        content={content}
        chart={chartForView}
        partnerChart={partnerForView}
        lang={reportLang}
        productName={productName}
      />

      <FollowupPanel
        lang={reportLang}
        remaining={remaining}
        total={total}
        items={items}
        onSubmit={handleFollowup}
        busy={busy}
        error={followupError}
        sample={isSample}
      />

      <p className="report-back">
        <a className="back-link" href="#/">
          {t.reportOfflineHome}
        </a>
      </p>
    </main>
  );
}
