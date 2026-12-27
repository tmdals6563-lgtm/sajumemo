import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { langFromTag } from '../i18n/lang';
import { UI, type UiCopy } from '../i18n/ui';
import type { ChartResult, Lang } from '../engine/types';

export type Theme = 'light' | 'dark';

const LANG_KEY = 'sajumemo:lang';
const THEME_KEY = 'sajumemo:theme';

interface AppContextValue {
  lang: Lang;
  t: UiCopy;
  setLang: (lang: Lang) => void;
  theme: Theme;
  toggleTheme: () => void;
  chart: ChartResult | null;
  setChart: (chart: ChartResult | null) => void;
  toast: string | null;
  showToast: (message: string) => void;
  /** Deletes every piece of app data on this device and returns true if a chart was also cleared. */
  wipeDeviceData: () => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode): the choice still applies to this tab */
  }
}

/** Korean browsers open in Korean, Japanese browsers in Japanese; everything else defaults to English. */
export function detectLang(): Lang {
  const stored = readStored(LANG_KEY);
  if (stored === 'ko' || stored === 'en' || stored === 'ja') return stored;
  const nav = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  const list = typeof navigator !== 'undefined' ? navigator.languages || [] : [];
  const first = list[0] || nav;
  return langFromTag(first);
}

export const DOCUMENT_TITLE: Record<Lang, string> = {
  ko: 'SajuMemo · 사주메모 — 당신의 사주를, 한 장의 기록으로',
  en: 'SajuMemo — Your Saju chart, read like a field note',
  ja: 'SajuMemo · 사주메모 — 四柱推命の命式を、一枚の記録に',
};

function detectTheme(): Theme {
  const stored = readStored(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);
  const [theme, setThemeState] = useState<Theme>(detectTheme);
  const [chart, setChartState] = useState<ChartResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = DOCUMENT_TITLE[lang];
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#14171a' : '#f4efe4');
  }, [theme]);

  useEffect(
    () => () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    writeStored(LANG_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      writeStored(THEME_KEY, next);
      return next;
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  const setChart = useCallback((next: ChartResult | null) => {
    setChartState(next);
  }, []);

  const wipeDeviceData = useCallback((): boolean => {
    try {
      const doomed: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('sajumemo:')) doomed.push(key);
      }
      doomed.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    try {
      window.sessionStorage.clear();
    } catch {
      /* ignore */
    }
    const hadChart = chart !== null;
    const nextLang = detectLang();
    setChartState(null);
    setLangState(nextLang);
    setThemeState(detectTheme());
    const copy = UI[nextLang];
    showToast(hadChart ? copy.wipeToastResult : copy.wipeToast);
    return hadChart;
  }, [chart, showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      t: UI[lang],
      setLang,
      theme,
      toggleTheme,
      chart,
      setChart,
      toast,
      showToast,
      wipeDeviceData,
    }),
    [lang, setLang, theme, toggleTheme, chart, setChart, toast, showToast, wipeDeviceData],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));
}
