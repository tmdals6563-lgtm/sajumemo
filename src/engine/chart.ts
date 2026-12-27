import {
  InvalidDateError,
  OutOfRangeError,
  calculateSaju,
  getJeolAround,
  lunarToSolar,
  solarToLunar,
  type ClockOption,
  type SajuOptions,
  type SajuResult,
} from '@fullstackfamily/manseryeok';
import { getCity } from './cities';
import {
  branchFromKo,
  getTenGod,
  pillarByIndex,
  pillarId,
  pillarRoman,
  splitPillar,
  stemFromKo,
} from './core';
import { getUtcOffsetMinutes } from './tz';
import {
  ChartError,
  type BirthInput,
  type ChartResult,
  type DateParts,
  type ElementKey,
  type ElementsSummary,
  type LuckCycle,
  type Pillar,
  type PillarKey,
  type TenGodCount,
  type TenGodKey,
} from './types';

export const YEAR_MIN = 1900;
export const YEAR_MAX = 2026;

const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];
const TEN_GOD_ORDER: TenGodKey[] = [
  'bigyeon',
  'geopjae',
  'siksin',
  'sanggwan',
  'pyeonjae',
  'jeongjae',
  'pyeongwan',
  'jeonggwan',
  'pyeonin',
  'jeongin',
];

function mapLibraryError(error: unknown): ChartError {
  if (error instanceof ChartError) return error;
  if (error instanceof InvalidDateError) return new ChartError('invalid-date', error.message);
  if (error instanceof OutOfRangeError) return new ChartError('out-of-range', error.message);
  return new ChartError('invalid-date', error instanceof Error ? error.message : String(error));
}

export function validateInput(input: BirthInput): void {
  if (!Number.isInteger(input.year) || input.year < YEAR_MIN || input.year > YEAR_MAX) {
    throw new ChartError('out-of-range', `Year must be between ${YEAR_MIN} and ${YEAR_MAX}.`);
  }
  if (!Number.isInteger(input.month) || input.month < 1 || input.month > 12) {
    throw new ChartError('invalid-input', 'Month must be between 1 and 12.');
  }
  if (!Number.isInteger(input.day) || input.day < 1 || input.day > 31) {
    throw new ChartError('invalid-input', 'Day must be between 1 and 31.');
  }
  if (input.calendar !== 'solar' && input.calendar !== 'lunar') {
    throw new ChartError('invalid-input', 'Unknown calendar.');
  }
  if (input.timeKnown) {
    if (!Number.isInteger(input.hour) || input.hour < 0 || input.hour > 23) {
      throw new ChartError('invalid-input', 'Hour must be between 0 and 23.');
    }
    if (!Number.isInteger(input.minute) || input.minute < 0 || input.minute > 59) {
      throw new ChartError('invalid-input', 'Minute must be between 0 and 59.');
    }
  }
  if (input.gender !== 'male' && input.gender !== 'female') {
    throw new ChartError('invalid-input', 'Gender is required for the luck-cycle direction.');
  }
  if (!getCity(input.cityId)) {
    throw new ChartError('invalid-input', 'Unknown city.');
  }
}

function buildPillar(
  key: PillarKey,
  hangul: string,
  hanja: string,
  dm: { element: ElementKey; yinYang: 'yang' | 'yin' },
): Pillar {
  const { stemKo, branchKo } = splitPillar(hangul);
  const stem = stemFromKo(stemKo);
  const branch = branchFromKo(branchKo);
  return {
    key,
    hangul,
    hanja,
    roman: pillarRoman(hangul),
    stem,
    branch,
    stemTenGod: key === 'day' ? null : getTenGod(dm.element, dm.yinYang, stem.element, stem.yinYang),
    branchTenGod: getTenGod(dm.element, dm.yinYang, branch.element, branch.yinYang),
  };
}

function summarizeElements(pillars: Array<Pillar | null>): ElementsSummary {
  const counts: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const p of pillars) {
    if (p) {
      counts[p.stem.element] += 1;
      counts[p.branch.element] += 1;
    }
  }
  const total = pillars.filter(Boolean).length * 2;
  const ratios = {} as Record<ElementKey, number>;
  for (const e of ELEMENT_ORDER) ratios[e] = total > 0 ? counts[e] / total : 0;
  const max = Math.max(...ELEMENT_ORDER.map((e) => counts[e]));
  return {
    counts,
    total,
    ratios,
    strongest: ELEMENT_ORDER.filter((e) => counts[e] === max),
    missing: ELEMENT_ORDER.filter((e) => counts[e] === 0),
  };
}

function summarizeTenGods(pillars: Array<Pillar | null>): TenGodCount[] {
  const tally = new Map<TenGodKey, number>();
  for (const p of pillars) {
    if (!p) continue;
    if (p.stemTenGod) tally.set(p.stemTenGod, (tally.get(p.stemTenGod) ?? 0) + 1);
    tally.set(p.branchTenGod, (tally.get(p.branchTenGod) ?? 0) + 1);
  }
  return [...tally.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || TEN_GOD_ORDER.indexOf(a.key) - TEN_GOD_ORDER.indexOf(b.key));
}

/**
 * Calculate the Four Pillars chart from a birth input.
 * 100% on-device: this function performs no network access.
 */
export function calculateChart(input: BirthInput): ChartResult {
  validateInput(input);
  const city = getCity(input.cityId);
  if (!city) throw new ChartError('invalid-input', 'Unknown city.');

  const hasHour = input.timeKnown;
  const hour = hasHour ? input.hour : undefined;
  const minute = hasHour ? input.minute : 0;

  // 1. Resolve the solar date (and lunar date for display).
  let solarDate: DateParts;
  let lunarDate: DateParts & { isLeapMonth: boolean };
  try {
    if (input.calendar === 'lunar') {
      const conv = lunarToSolar(input.year, input.month, input.day, input.isLeapMonth);
      solarDate = { year: conv.solar.year, month: conv.solar.month, day: conv.solar.day };
      lunarDate = { year: input.year, month: input.month, day: input.day, isLeapMonth: input.isLeapMonth };
    } else {
      const conv = solarToLunar(input.year, input.month, input.day);
      solarDate = { year: conv.solar.year, month: conv.solar.month, day: conv.solar.day };
      lunarDate = {
        year: conv.lunar.year,
        month: conv.lunar.month,
        day: conv.lunar.day,
        isLeapMonth: conv.lunar.isLeapMonth,
      };
    }
  } catch (error) {
    throw mapLibraryError(error);
  }

  // 2. Clock basis: Korea uses the historical legal clock (incl. 1954–61 UTC+8:30 and DST);
  //    other cities use the IANA offset for the birth date (DST-aware) plus the city's longitude.
  const tzOffsetMinutes = getUtcOffsetMinutes(
    city.tz,
    solarDate.year,
    solarDate.month,
    solarDate.day,
    hour ?? 12,
    minute,
  );
  const clockBasis: 'korea-legal' | 'fixed-offset' = city.isKorea ? 'korea-legal' : 'fixed-offset';
  const clock: ClockOption = city.isKorea ? 'korea-legal' : { utcOffsetMinutes: tzOffsetMinutes };

  const useEquationOfTime = hasHour && solarDate.year >= 1800 && solarDate.year <= 2050;
  const options: SajuOptions = {
    longitude: city.lon,
    applyTimeCorrection: true,
    clock,
    ...(useEquationOfTime ? { equationOfTime: true } : {}),
    ...(input.calendar === 'lunar' ? { lunar: true, isLeapMonth: input.isLeapMonth } : {}),
  };

  let saju: SajuResult;
  try {
    saju = calculateSaju(input.year, input.month, input.day, hour, minute, options);
  } catch (error) {
    // The equation-of-time table exists only for 1800–2050; retry without it if the range rejects it.
    if (useEquationOfTime && error instanceof RangeError) {
      const retryOptions = { ...options };
      delete retryOptions.equationOfTime;
      try {
        saju = calculateSaju(input.year, input.month, input.day, hour, minute, retryOptions);
      } catch (retryError) {
        throw mapLibraryError(retryError);
      }
    } else {
      throw mapLibraryError(error);
    }
  }

  // 3. Pillars + Day Master.
  const dayStemKo = splitPillar(saju.dayPillar).stemKo;
  const dayStem = stemFromKo(dayStemKo);
  const dm = { element: dayStem.element, yinYang: dayStem.yinYang };

  const yearPillar = buildPillar('year', saju.yearPillar, saju.yearPillarHanja, dm);
  const monthPillar = buildPillar('month', saju.monthPillar, saju.monthPillarHanja, dm);
  const dayPillar = buildPillar('day', saju.dayPillar, saju.dayPillarHanja, dm);
  const hourPillar =
    saju.hourPillar && saju.hourPillarHanja
      ? buildPillar('hour', saju.hourPillar, saju.hourPillarHanja, dm)
      : null;

  const pillars = { year: yearPillar, month: monthPillar, day: dayPillar, hour: hourPillar };
  const elements = summarizeElements([yearPillar, monthPillar, dayPillar, hourPillar]);
  const tenGods = summarizeTenGods([yearPillar, monthPillar, dayPillar, hourPillar]);

  // 4. Luck cycle direction + start age (3 days = 1 year), reference term shown for transparency.
  const forward = (input.gender === 'male') === (yearPillar.stem.yinYang === 'yang');
  const refHour = hour ?? 12;
  const refMinute = hasHour ? minute : 0;
  const around = getJeolAround(solarDate.year, solarDate.month, solarDate.day, refHour, refMinute, { clock });
  const termToUtc = (t: { year: number; month: number; day: number; hour: number; minute: number }): number =>
    Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute) - 9 * 3600 * 1000;
  const birthUtc =
    Date.UTC(solarDate.year, solarDate.month - 1, solarDate.day, refHour, refMinute) -
    tzOffsetMinutes * 60 * 1000;
  const prevUtc = termToUtc(around.prev);
  const nextUtc = termToUtc(around.next);
  const rawDiff = forward ? nextUtc - birthUtc : birthUtc - prevUtc;
  const diffMinutes = Math.abs(rawDiff) / 60000;
  const startAgeMonths = Math.round((diffMinutes / (3 * 24 * 60)) * 12);
  const startAgeYears = Math.floor(startAgeMonths / 12);
  const startAgeMonthsRemainder = startAgeMonths % 12;

  const refTerm = forward ? around.next : around.prev;
  const monthIdx = pillarId(saju.monthPillar);
  const cycles: LuckCycle[] = [1, 2, 3].map((k) => {
    const idx = forward ? monthIdx + k : monthIdx - k;
    const p = pillarByIndex(idx);
    const start = startAgeYears + 10 * (k - 1);
    return {
      pillarHangul: p.hangul,
      pillarHanja: p.hanja,
      pillarRoman: p.roman,
      startAge: start,
      endAge: start + 10,
    };
  });

  const boundary = saju.sajuBoundary
    ? {
        termKo: saju.sajuBoundary.term.name,
        termIndex: saju.sajuBoundary.term.index,
        at: { hour: saju.sajuBoundary.at.hour, minute: saju.sajuBoundary.at.minute },
        nearBoundary: saju.nearBoundary,
      }
    : null;

  return {
    schemaVersion: 'sajumemo.chart.v1',
    input: { ...input, nickname: input.nickname.trim().slice(0, 20) },
    nickname: input.nickname.trim().slice(0, 20),
    city,
    solarDate,
    lunarDate,
    calendarUsed: input.calendar,
    hasHour,
    pillars,
    dayMaster: dayStem,
    dayPillar,
    elements,
    tenGods,
    luck: {
      direction: forward ? 'forward' : 'backward',
      startAgeMonths,
      startAgeYears,
      startAgeMonthsRemainder,
      referenceTerm: {
        ko: refTerm.name,
        hanja: refTerm.nameHanja,
        side: forward ? 'next' : 'prev',
        year: refTerm.year,
        month: refTerm.month,
        day: refTerm.day,
        hour: refTerm.hour,
        minute: refTerm.minute,
      },
      cycles,
      noonAssumed: !hasHour,
    },
    calculation: {
      cityLon: city.lon,
      tzOffsetMinutes,
      clockBasis,
      inputHour: hasHour ? input.hour : null,
      inputMinute: hasHour ? input.minute : null,
      correctedTime: saju.correctedTime ?? null,
      isTimeCorrected: saju.isTimeCorrected,
      equationOfTimeSeconds: saju.equationOfTimeSeconds ?? null,
      boundary,
    },
  };
}
