import type { ChartResult, ElementKey, TenGodKey, YinYang } from './types';

/**
 * The ONLY chart representation that may ever be sent to a server (M2 AI report API).
 *
 * Deliberately excluded: nickname, email, raw birth date/time, birth city, calendar input date.
 * What remains is the calculated chart itself (pillars, elements, ten gods, luck direction),
 * which is what an AI report needs — nothing that identifies the person directly.
 */
export interface SanitizedChartPayload {
  schemaVersion: 'sajumemo.chart.v1';
  hasHour: boolean;
  calendarUsed: 'solar' | 'lunar';
  dayMaster: {
    ko: string;
    hanja: string;
    roman: string;
    element: ElementKey;
    yinYang: YinYang;
  };
  pillars: Array<{
    key: 'year' | 'month' | 'day' | 'hour';
    stem: string;
    branch: string;
    stemElement: ElementKey;
    branchElement: ElementKey;
    stemTenGod: TenGodKey | null;
    branchTenGod: TenGodKey;
  }>;
  elements: {
    counts: Record<ElementKey, number>;
    total: number;
  };
  tenGods: Array<{ key: TenGodKey; count: number }>;
  luck: {
    direction: 'forward' | 'backward';
    startAgeMonths: number;
    cycles: string[];
  };
  boundaryUncertain: boolean;
}

export function buildSanitizedChartPayload(chart: ChartResult): SanitizedChartPayload {
  const pillars = [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour]
    .filter((p): p is NonNullable<typeof p> => p !== null)
    .map((p) => ({
      key: p.key,
      stem: p.stem.ko,
      branch: p.branch.ko,
      stemElement: p.stem.element,
      branchElement: p.branch.element,
      stemTenGod: p.stemTenGod,
      branchTenGod: p.branchTenGod,
    }));

  return {
    schemaVersion: 'sajumemo.chart.v1',
    hasHour: chart.hasHour,
    calendarUsed: chart.calendarUsed,
    dayMaster: {
      ko: chart.dayMaster.ko,
      hanja: chart.dayMaster.hanja,
      roman: chart.dayMaster.roman,
      element: chart.dayMaster.element,
      yinYang: chart.dayMaster.yinYang,
    },
    pillars,
    elements: {
      counts: { ...chart.elements.counts },
      total: chart.elements.total,
    },
    tenGods: chart.tenGods.map((t) => ({ key: t.key, count: t.count })),
    luck: {
      direction: chart.luck.direction,
      startAgeMonths: chart.luck.startAgeMonths,
      cycles: chart.luck.cycles.map((c) => c.pillarHangul),
    },
    boundaryUncertain: chart.calculation.boundary?.nearBoundary ?? false,
  };
}
