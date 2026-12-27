import { LEGAL } from '../content/legal';
import type { Lang } from '../engine/types';
import { useApp } from '../state/AppContext';
import { BrandMark, SealStamp } from './BrandMark';

const FOOTER_SUB: Record<Lang, string> = {
  ko: '사주메모',
  en: 'K-Saju note',
  ja: '四柱推命ノート',
};

export function Footer({ onWipe }: { onWipe: () => void }) {
  const { lang, t } = useApp();

  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <div className="footer-brand-row">
            <BrandMark size={30} />
            <strong>SajuMemo</strong>
            <span>{FOOTER_SUB[lang]}</span>
            <SealStamp size={22} />
          </div>
          <p>{t.footerBlurb}</p>
        </div>

        <nav className="footer-col" aria-label={t.footerLegal}>
          <h2>{t.footerLegal}</h2>
          <ul>
            <li>
              <a href="#/legal/terms">{LEGAL.terms[lang].title}</a>
            </li>
            <li>
              <a href="#/legal/privacy">{LEGAL.privacy[lang].title}</a>
            </li>
            <li>
              <a href="#/legal/refund">{LEGAL.refund[lang].title}</a>
            </li>
            <li>
              <a href="#/legal/disclaimer">{LEGAL.disclaimer[lang].title}</a>
            </li>
          </ul>
        </nav>

        <div className="footer-col footer-contact">
          <h2>{t.footerContact}</h2>
          <p className="contact-address">{t.footerContactPlaceholder}</p>
          <p className="contact-note">{t.footerContactNote}</p>
          <button type="button" className="btn btn-ghost btn-small" data-testid="wipe-data" onClick={onWipe}>
            {t.footerWipe}
          </button>
        </div>
      </div>

      <div className="shell footer-bottom">
        <span>{t.footerCopyright}</span>
        <span>{t.footerMade}</span>
      </div>
    </footer>
  );
}
