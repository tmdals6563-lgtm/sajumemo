import type { Lang } from '../engine/types';
import { useApp } from '../state/AppContext';
import { BrandMark } from './BrandMark';

const LANG_OPTIONS: Array<{ code: Lang; short: string; name: string }> = [
  { code: 'ko', short: '한', name: '한국어' },
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'ja', short: '日', name: '日本語' },
];

const BRAND_SUB: Record<Lang, string> = {
  ko: '사주메모',
  en: '사주메모 · K-Saju note',
  ja: '사주메모 · 四柱推命ノート',
};

export function Header() {
  const { lang, t, setLang, theme, toggleTheme } = useApp();

  return (
    <header className="site-header">
      <div className="dancheong" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="shell header-inner">
        <a className="brand" href="#/" aria-label={`${t.brand} — ${t.navHome}`}>
          <BrandMark size={38} />
          <span className="brand-text">
            <strong>SajuMemo</strong>
            <span className="brand-sub">{BRAND_SUB[lang]}</span>
          </span>
        </a>

        <div className="header-actions">
          <div className="segmented lang-toggle" role="group" aria-label={t.langLabel}>
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                data-testid={`lang-${opt.code}`}
                lang={opt.code}
                aria-pressed={lang === opt.code}
                aria-label={opt.name}
                title={opt.name}
                onClick={() => setLang(opt.code)}
              >
                <span className="lang-short" aria-hidden="true">
                  {opt.short}
                </span>
                <span className="lang-full" aria-hidden="true">
                  {opt.name}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="icon-btn"
            data-testid="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? t.themeToDark : t.themeToLight}
            title={theme === 'light' ? t.themeToDark : t.themeToLight}
          >
            {theme === 'light' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a.7.7 0 0 0-.9-.9 9.8 9.8 0 1 0 12.6 12.6.7.7 0 0 0-.9-.9Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
                <path
                  d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M18.6 5.4l-1.5 1.5M6.9 17.1l-1.5 1.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
